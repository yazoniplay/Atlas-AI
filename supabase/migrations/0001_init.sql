-- Atlas AI — initial schema: profiles, conversations, messages, usage.
-- Run in the Supabase SQL editor, or with `supabase db push`.
--
-- Security model
--   * Every table has Row Level Security enabled.
--   * Users can read their own rows. They can create, rename and delete their
--     own conversations. They can NOT write messages, usage or their plan:
--     those are written only by the server with the service-role key, after
--     plan and quota checks.

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  plan text not null default 'free'
    check (plan in ('free', 'core', 'insight', 'data', 'enterprise')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  subscription_status text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
-- No insert/update/delete policies: the plan column must never be user-writable.

-- Create a profile whenever a user signs up (email or OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Conversations
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'New chat' check (char_length(title) between 1 and 200),
  model_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations (user_id, updated_at desc);

alter table public.conversations enable row level security;

drop policy if exists "conversations: read own" on public.conversations;
create policy "conversations: read own" on public.conversations
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "conversations: update own" on public.conversations;
create policy "conversations: update own" on public.conversations
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "conversations: delete own" on public.conversations;
create policy "conversations: delete own" on public.conversations
  for delete to authenticated using (user_id = (select auth.uid()));

-- Users may only rename conversations; other columns are server-managed.
revoke update on public.conversations from authenticated;
grant update (title) on public.conversations to authenticated;

-- ---------------------------------------------------------------------------
-- Messages
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  model_id text,
  -- 'complete' | 'stopped' (user aborted) | 'error'
  status text not null default 'complete' check (status in ('complete', 'stopped', 'error')),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "messages: read own" on public.messages;
create policy "messages: read own" on public.messages
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Usage events: one row per chat request. Drives daily caps, per-minute rate
-- limits and the global token budget.
-- ---------------------------------------------------------------------------
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  model_id text not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists usage_events_user_created_idx
  on public.usage_events (user_id, created_at desc);
create index if not exists usage_events_created_idx
  on public.usage_events (created_at);

alter table public.usage_events enable row level security;

drop policy if exists "usage: read own" on public.usage_events;
create policy "usage: read own" on public.usage_events
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- consume_quota: atomically checks limits and records a usage event.
--
-- A per-user advisory lock serialises concurrent requests from the same user,
-- so parallel requests cannot slip past a cap. Days are UTC.
--
-- Returns json: { status, event_id, used_today, model_used_today }
--   status: 'ok' | 'rate_limited' | 'daily_limit' | 'model_limit'
-- ---------------------------------------------------------------------------
create or replace function public.consume_quota(
  p_user_id uuid,
  p_model_id text,
  p_daily_limit integer,
  p_model_daily_limit integer, -- null = no per-model cap
  p_per_minute_limit integer
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_used_today integer;
  v_model_used_today integer;
  v_last_minute integer;
  v_event_id bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select count(*) into v_last_minute
  from public.usage_events
  where user_id = p_user_id and created_at > now() - interval '1 minute';

  select count(*), count(*) filter (where model_id = p_model_id)
  into v_used_today, v_model_used_today
  from public.usage_events
  where user_id = p_user_id and created_at >= v_day_start;

  if v_last_minute >= p_per_minute_limit then
    return json_build_object('status', 'rate_limited', 'used_today', v_used_today,
      'model_used_today', v_model_used_today);
  end if;

  if v_used_today >= p_daily_limit then
    return json_build_object('status', 'daily_limit', 'used_today', v_used_today,
      'model_used_today', v_model_used_today);
  end if;

  if p_model_daily_limit is not null and v_model_used_today >= p_model_daily_limit then
    return json_build_object('status', 'model_limit', 'used_today', v_used_today,
      'model_used_today', v_model_used_today);
  end if;

  insert into public.usage_events (user_id, model_id)
  values (p_user_id, p_model_id)
  returning id into v_event_id;

  return json_build_object('status', 'ok', 'event_id', v_event_id,
    'used_today', v_used_today + 1, 'model_used_today', v_model_used_today + 1);
end;
$$;

-- Total tokens spent by everyone today (UTC), for the global budget.
create or replace function public.global_tokens_today()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(prompt_tokens + completion_tokens), 0)::bigint
  from public.usage_events
  where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
$$;

-- Only the server (service role) may call these.
revoke all on function public.consume_quota(uuid, text, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.global_tokens_today() from public, anon, authenticated;
grant execute on function public.consume_quota(uuid, text, integer, integer, integer) to service_role;
grant execute on function public.global_tokens_today() to service_role;

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- conversations.updated_at is bumped by the server when a message is added,
-- so renaming a chat does not reorder the sidebar.

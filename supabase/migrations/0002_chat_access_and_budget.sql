-- Atlas AI — chat access and global spending guard.
-- Run after 0001_init.sql in the Supabase SQL editor or with supabase db push.

-- Allow users to create their own conversation rows. Model and message writes
-- from the chat endpoint still use the server-only service role after checks.
grant select, insert, delete on public.conversations to authenticated;
grant update (title) on public.conversations to authenticated;

drop policy if exists "conversations: insert own" on public.conversations;
create policy "conversations: insert own" on public.conversations
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Explicit profile read permission for the per-request plan lookup.
-- The existing RLS policy still limits this to auth.uid() = profiles.id.
grant select on public.profiles to authenticated;

-- Explicit read grants complement (not replace) the existing ownership RLS.
grant select on public.messages to authenticated;
grant select on public.usage_events to authenticated;

-- Reservations prevent concurrent requests from racing past the daily token
-- budget. Rows expire automatically after 30 minutes if a stream is interrupted.
create table if not exists public.global_token_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reserved_tokens integer not null check (reserved_tokens > 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes')
);

create index if not exists global_token_reservations_expiry_idx
  on public.global_token_reservations (expires_at);
alter table public.global_token_reservations enable row level security;
revoke all on public.global_token_reservations from public, anon, authenticated;
grant all on public.global_token_reservations to service_role;

-- A single advisory lock serializes reservations across all accounts.
create or replace function public.reserve_global_tokens(
  p_user_id uuid,
  p_reserved_tokens integer,
  p_daily_budget bigint
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_used_tokens bigint;
  v_reserved_tokens bigint;
  v_reservation_id uuid;
begin
  if p_reserved_tokens is null or p_reserved_tokens < 1 or p_daily_budget is null or p_daily_budget < 1 then
    return json_build_object('status', 'invalid');
  end if;

  perform pg_advisory_xact_lock(0, 73119);

  delete from public.global_token_reservations where expires_at < now();

  select coalesce(sum(prompt_tokens + completion_tokens), 0)::bigint
    into v_used_tokens
    from public.usage_events
    where created_at >= v_day_start;

  select coalesce(sum(reserved_tokens), 0)::bigint
    into v_reserved_tokens
    from public.global_token_reservations
    where created_at >= v_day_start and expires_at > now();

  if v_used_tokens + v_reserved_tokens + p_reserved_tokens > p_daily_budget then
    return json_build_object(
      'status', 'budget_reached',
      'used_tokens', v_used_tokens,
      'reserved_tokens', v_reserved_tokens
    );
  end if;

  insert into public.global_token_reservations (user_id, reserved_tokens)
    values (p_user_id, p_reserved_tokens)
    returning id into v_reservation_id;

  return json_build_object('status', 'ok', 'reservation_id', v_reservation_id);
end;
$$;

create or replace function public.release_global_tokens(
  p_user_id uuid,
  p_reservation_id uuid
)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.global_token_reservations
  where id = p_reservation_id and user_id = p_user_id;
$$;

revoke all on function public.reserve_global_tokens(uuid, integer, bigint) from public, anon, authenticated;
revoke all on function public.release_global_tokens(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reserve_global_tokens(uuid, integer, bigint) to service_role;
grant execute on function public.release_global_tokens(uuid, uuid) to service_role;

-- Separate internal web-research provider usage from the user's model-token allowance.
-- The five-hour user allowance counts the selected Atlas model only. The shared
-- daily server budget continues to account for both model and research tokens.

alter table public.usage_events
  add column if not exists research_prompt_tokens integer not null default 0
    check (research_prompt_tokens >= 0),
  add column if not exists research_completion_tokens integer not null default 0
    check (research_completion_tokens >= 0);

comment on column public.usage_events.research_prompt_tokens is
  'Internal browser-search prompt tokens; excluded from the per-user five-hour model allowance.';
comment on column public.usage_events.research_completion_tokens is
  'Internal browser-search completion tokens; excluded from the per-user five-hour model allowance.';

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

  select coalesce(sum(
    prompt_tokens::bigint
    + completion_tokens::bigint
    + research_prompt_tokens::bigint
    + research_completion_tokens::bigint
  ), 0)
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

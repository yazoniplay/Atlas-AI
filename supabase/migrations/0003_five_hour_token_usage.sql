-- Atlas AI — context capacity and rolling five-hour token usage.
-- Run after 0001_init.sql and 0002_chat_access_and_budget.sql.
--
-- This replaces per-day / per-model message counts and per-minute request
-- quotas with a per-user token allowance over the most recent five hours.
-- Each in-flight request reserves its estimated prompt + output tokens before
-- the provider call. The API replaces that reservation with actual usage when
-- the stream finishes, so parallel requests cannot overspend the allowance.

drop function if exists public.consume_quota(uuid, text, integer, integer, integer);

-- A crashed/abandoned in-flight request must not reserve capacity for five
-- hours. Completed rows clear this value; unfinished reservations expire.
alter table public.usage_events
  add column if not exists reservation_expires_at timestamptz;

create or replace function public.reserve_user_usage(
  p_user_id uuid,
  p_model_id text,
  p_five_hour_limit integer,
  p_reserved_tokens integer
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used_tokens bigint;
  v_remaining_tokens bigint;
  v_event record;
  v_event_id bigint;
  v_reset_at timestamptz;
begin
  if p_user_id is null
    or p_five_hour_limit is null
    or p_five_hour_limit < 1
    or p_reserved_tokens is null
    or p_reserved_tokens < 1
  then
    return json_build_object('status', 'invalid');
  end if;

  if p_reserved_tokens > p_five_hour_limit then
    return json_build_object(
      'status', 'request_exceeds_window',
      'used_tokens', 0,
      'limit_tokens', p_five_hour_limit
    );
  end if;

  -- Serialize reservations per account to prevent concurrent requests from
  -- passing the same remaining allowance.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select coalesce(sum(prompt_tokens::bigint + completion_tokens::bigint), 0)
    into v_used_tokens
    from public.usage_events
    where user_id = p_user_id
      and created_at > now() - interval '5 hours'
      and (reservation_expires_at is null or reservation_expires_at > now());

  if v_used_tokens + p_reserved_tokens > p_five_hour_limit then
    v_remaining_tokens := v_used_tokens;

    -- Find the first expiry that releases enough old token usage for this
    -- request to fit again. The returned timestamp is an estimate based on
    -- recorded usage events in this rolling window.
    for v_event in
      select
        case
          when reservation_expires_at is null then created_at + interval '5 hours'
          else least(created_at + interval '5 hours', reservation_expires_at)
        end as expires_at,
        (prompt_tokens::bigint + completion_tokens::bigint) as token_cost
      from public.usage_events
      where user_id = p_user_id
        and created_at > now() - interval '5 hours'
        and (reservation_expires_at is null or reservation_expires_at > now())
      order by expires_at asc, id asc
    loop
      v_remaining_tokens := greatest(0, v_remaining_tokens - v_event.token_cost);
      v_reset_at := v_event.expires_at;
      exit when v_remaining_tokens + p_reserved_tokens <= p_five_hour_limit;
    end loop;

    return json_build_object(
      'status', 'usage_limit',
      'used_tokens', v_used_tokens,
      'limit_tokens', p_five_hour_limit,
      'reset_at', v_reset_at
    );
  end if;

  -- Reserve the whole expected request in prompt_tokens. The chat route
  -- replaces this reservation with actual prompt/completion usage on finish.
  insert into public.usage_events (
    user_id,
    model_id,
    prompt_tokens,
    completion_tokens,
    reservation_expires_at
  )
  values (
    p_user_id,
    p_model_id,
    p_reserved_tokens,
    0,
    now() + interval '30 minutes'
  )
  returning id into v_event_id;

  return json_build_object(
    'status', 'ok',
    'event_id', v_event_id,
    'used_tokens', v_used_tokens + p_reserved_tokens,
    'limit_tokens', p_five_hour_limit
  );
end;
$$;

revoke all on function public.reserve_user_usage(uuid, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.reserve_user_usage(uuid, text, integer, integer)
  to service_role;

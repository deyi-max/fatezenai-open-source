create or replace function create_free_daily_ask_session(
  p_user_id uuid,
  p_birth_profile_id uuid,
  p_natal_chart_id uuid,
  p_question_type text,
  p_question_text text,
  p_context_json jsonb,
  p_answer_json jsonb,
  p_generation_source text
)
returns table (
  id uuid,
  question_type text,
  question text,
  question_text text,
  answer jsonb,
  answer_json jsonb,
  used_credits int,
  credits_used int,
  price_type text,
  created_at timestamptz,
  remaining_free_daily_asks int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz := (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC');
  v_window_end timestamptz := ((date_trunc('day', now() at time zone 'UTC') + interval '1 day') at time zone 'UTC');
  v_used_count int;
  v_session_id uuid;
  v_created_at timestamptz;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'UNAUTHORIZED_FREE_ASK_CREATE' using errcode = '28000';
  end if;

  perform 1
    from profiles
    where profiles.id = p_user_id
    for update;

  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;

  select count(*)
    into v_used_count
    from ask_sessions
    where ask_sessions.user_id = p_user_id
      and ask_sessions.price_type = 'free_trial'
      and ask_sessions.created_at >= v_window_start
      and ask_sessions.created_at < v_window_end;

  if v_used_count >= 1 then
    raise exception 'FREE_DAILY_ASK_LIMIT_REACHED' using errcode = 'P0001';
  end if;

  insert into ask_sessions (
    user_id,
    birth_profile_id,
    natal_chart_id,
    question_type,
    question,
    question_text,
    context_json,
    answer,
    answer_json,
    price_type,
    used_credits,
    credits_used,
    generation_source
  )
  values (
    p_user_id,
    p_birth_profile_id,
    p_natal_chart_id,
    p_question_type,
    p_question_text,
    p_question_text,
    p_context_json,
    p_answer_json,
    p_answer_json,
    'free_trial',
    0,
    0,
    p_generation_source
  )
  returning ask_sessions.id, ask_sessions.created_at
    into v_session_id, v_created_at;

  return query
    select
      v_session_id,
      p_question_type,
      p_question_text,
      p_question_text,
      p_answer_json,
      p_answer_json,
      0,
      0,
      'free_trial',
      v_created_at,
      0;
end;
$$;

grant execute on function create_free_daily_ask_session(
  uuid,
  uuid,
  uuid,
  text,
  text,
  jsonb,
  jsonb,
  text
) to authenticated;

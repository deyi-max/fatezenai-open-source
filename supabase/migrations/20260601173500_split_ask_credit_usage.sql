alter table entitlements
  add column if not exists monthly_ask_used_credits int not null default 0,
  add column if not exists purchased_ask_used_credits int not null default 0,
  add column if not exists monthly_credit_period_start timestamptz,
  add column if not exists monthly_credit_period_end timestamptz;

update entitlements
  set monthly_ask_used_credits = least(used_credits, monthly_ask_credits),
      purchased_ask_used_credits = greatest(used_credits - monthly_ask_credits, 0)
  where used_credits > 0
    and monthly_ask_used_credits = 0
    and purchased_ask_used_credits = 0;

create or replace function consume_ask_credit_and_create_session(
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
  question_text text,
  answer_json jsonb,
  credits_used int,
  price_type text,
  created_at timestamptz,
  remaining_credits int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entitlement entitlements%rowtype;
  v_monthly_remaining int;
  v_purchased_remaining int;
  v_price_type text;
  v_session ask_sessions%rowtype;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'UNAUTHORIZED_ASK_CREDIT_CONSUME' using errcode = '28000';
  end if;

  select *
    into v_entitlement
    from entitlements
    where user_id = p_user_id
    for update;

  if not found then
    raise exception 'INSUFFICIENT_CREDITS' using errcode = 'P0001';
  end if;

  v_monthly_remaining :=
    greatest(v_entitlement.monthly_ask_credits - v_entitlement.monthly_ask_used_credits, 0);
  v_purchased_remaining :=
    greatest(v_entitlement.purchased_credits - v_entitlement.purchased_ask_used_credits, 0);

  if v_monthly_remaining + v_purchased_remaining <= 0 then
    raise exception 'INSUFFICIENT_CREDITS' using errcode = 'P0001';
  end if;

  if v_monthly_remaining > 0 then
    v_price_type := 'subscription_credit';

    update entitlements
      set monthly_ask_used_credits = monthly_ask_used_credits + 1,
          used_credits = monthly_ask_used_credits + purchased_ask_used_credits + 1,
          updated_at = now()
      where id = v_entitlement.id;
  else
    v_price_type := 'purchased_credit';

    update entitlements
      set purchased_ask_used_credits = purchased_ask_used_credits + 1,
          used_credits = monthly_ask_used_credits + purchased_ask_used_credits + 1,
          updated_at = now()
      where id = v_entitlement.id;
  end if;

  insert into ask_sessions (
    user_id,
    birth_profile_id,
    natal_chart_id,
    question_type,
    question_text,
    context_json,
    answer_json,
    price_type,
    credits_used,
    generation_source
  )
  values (
    p_user_id,
    p_birth_profile_id,
    p_natal_chart_id,
    p_question_type,
    p_question_text,
    p_context_json,
    p_answer_json,
    v_price_type,
    1,
    p_generation_source
  )
  returning *
    into v_session;

  return query
    select
      v_session.id,
      v_session.question_type,
      v_session.question_text,
      v_session.answer_json,
      v_session.credits_used,
      v_session.price_type,
      v_session.created_at,
      v_monthly_remaining + v_purchased_remaining - 1;
end;
$$;

grant execute on function consume_ask_credit_and_create_session(
  uuid,
  uuid,
  uuid,
  text,
  text,
  jsonb,
  jsonb,
  text
) to authenticated;

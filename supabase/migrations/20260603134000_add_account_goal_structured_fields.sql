alter table daily_readings add column if not exists theme text;
alter table daily_readings add column if not exists summary text;
alter table daily_readings add column if not exists suitable jsonb not null default '[]'::jsonb;
alter table daily_readings add column if not exists avoid jsonb not null default '[]'::jsonb;
alter table daily_readings add column if not exists career jsonb not null default '{}'::jsonb;
alter table daily_readings add column if not exists wealth jsonb not null default '{}'::jsonb;
alter table daily_readings add column if not exists relationship jsonb not null default '{}'::jsonb;
alter table daily_readings add column if not exists health jsonb not null default '{}'::jsonb;
alter table daily_readings add column if not exists action_advice text;
alter table daily_readings add column if not exists risk_warning text;
alter table daily_readings add column if not exists raw_json jsonb not null default '{}'::jsonb;

alter table ask_sessions add column if not exists question text;
alter table ask_sessions add column if not exists answer jsonb not null default '{}'::jsonb;
alter table ask_sessions add column if not exists used_credits int not null default 0;

update ask_sessions
set
  question = coalesce(question, question_text),
  answer = case
    when answer = '{}'::jsonb then answer_json
    else answer
  end,
  used_credits = case
    when used_credits = 0 then credits_used
    else used_credits
  end;

create or replace function sync_ask_session_goal_fields()
returns trigger
language plpgsql
as $$
begin
  new.question := coalesce(new.question, new.question_text);
  if new.answer is null or new.answer = '{}'::jsonb then
    new.answer := new.answer_json;
  end if;
  if new.used_credits = 0 then
    new.used_credits := new.credits_used;
  end if;
  return new;
end;
$$;

drop trigger if exists ask_sessions_sync_goal_fields on ask_sessions;
create trigger ask_sessions_sync_goal_fields
  before insert or update on ask_sessions
  for each row execute function sync_ask_session_goal_fields();

alter table ming_profiles add column if not exists ten_gods_json jsonb not null default '{}'::jsonb;
alter table ming_profiles add column if not exists created_at timestamptz not null default now();
alter table ming_profiles add column if not exists updated_at timestamptz not null default now();

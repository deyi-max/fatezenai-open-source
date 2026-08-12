-- One-time audited cleanup for historical JSONB daily reading payloads.
-- Product canonical states are advance, observe, adjust, consolidate.
-- Historical database value "hold" is migrated to "observe".
-- Runtime code must reject "hold" and any unknown value after this migration.
--
-- Rollback / backup note:
--   Before production execution, take a Supabase database backup or export affected rows:
--   select id, full_json, raw_json from daily_readings
--   where full_json #>> '{decisionMode,posture}' = 'hold'
--      or raw_json #>> '{decisionMode,posture}' = 'hold';
--
-- Idempotent:
--   Re-running this migration is safe. Once all "hold" values are converted,
--   both update statements affect zero rows.

do $$
declare
  before_full_count integer;
  before_raw_count integer;
  after_full_count integer;
  after_raw_count integer;
  invalid_full_count integer;
  invalid_raw_count integer;
begin
  select count(*) into before_full_count
  from daily_readings
  where full_json #>> '{decisionMode,posture}' = 'hold';

  select count(*) into before_raw_count
  from daily_readings
  where raw_json #>> '{decisionMode,posture}' = 'hold';

  raise notice 'before hold migration: full_json=% raw_json=%', before_full_count, before_raw_count;

  update daily_readings
  set
    full_json = jsonb_set(full_json, '{decisionMode,posture}', '"observe"', false),
    updated_at = now()
  where full_json #>> '{decisionMode,posture}' = 'hold';

  update daily_readings
  set
    raw_json = jsonb_set(raw_json, '{decisionMode,posture}', '"observe"', false),
    updated_at = now()
  where raw_json #>> '{decisionMode,posture}' = 'hold';

  select count(*) into after_full_count
  from daily_readings
  where full_json #>> '{decisionMode,posture}' = 'hold';

  select count(*) into after_raw_count
  from daily_readings
  where raw_json #>> '{decisionMode,posture}' = 'hold';

  raise notice 'after hold migration: full_json=% raw_json=%', after_full_count, after_raw_count;

  select count(*) into invalid_full_count
  from daily_readings
  where full_json #>> '{decisionMode,posture}' is not null
    and full_json #>> '{decisionMode,posture}' not in ('advance', 'observe', 'adjust', 'consolidate');

  select count(*) into invalid_raw_count
  from daily_readings
  where raw_json #>> '{decisionMode,posture}' is not null
    and raw_json #>> '{decisionMode,posture}' not in ('advance', 'observe', 'adjust', 'consolidate');

  if after_full_count > 0 or after_raw_count > 0 or invalid_full_count > 0 or invalid_raw_count > 0 then
    raise exception 'daily_readings contains invalid posture values after migration: hold_full=% hold_raw=% invalid_full=% invalid_raw=%',
      after_full_count,
      after_raw_count,
      invalid_full_count,
      invalid_raw_count;
  end if;
end $$;

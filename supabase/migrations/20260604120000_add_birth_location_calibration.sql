alter table birth_profiles
  add column if not exists birth_place_formatted text,
  add column if not exists birth_place_country text,
  add column if not exists birth_place_country_code text,
  add column if not exists birth_place_region text,
  add column if not exists birth_place_city text,
  add column if not exists birth_place_result_type text,
  add column if not exists birth_place_provider text not null default 'manual',
  add column if not exists birth_place_provider_id text,
  add column if not exists birth_place_confidence numeric,
  add column if not exists birth_place_timezone_source text not null default 'manual',
  add column if not exists true_solar_time time,
  add column if not exists true_solar_offset_minutes integer,
  add column if not exists true_solar_method text not null default 'none',
  add column if not exists time_calibration_notes jsonb not null default '[]'::jsonb;

create index if not exists birth_profiles_user_created_idx
  on birth_profiles(user_id, created_at desc);

alter table public.birth_profiles
  add column if not exists birth_utc_offset_minutes integer;

alter table public.birth_profiles
  drop constraint if exists birth_profiles_birth_utc_offset_minutes_check;

alter table public.birth_profiles
  add constraint birth_profiles_birth_utc_offset_minutes_check
  check (birth_utc_offset_minutes between -840 and 840);

comment on column public.birth_profiles.birth_utc_offset_minutes is
  '出生当地法定时间的 UTC 偏移分钟数；用于夏令时回拨重复时刻消歧。历史记录不猜测、不回填。';

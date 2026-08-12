create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  auth_provider text,
  timezone text not null default 'UTC',
  locale text not null default 'zh-CN',
  onboarding_status text not null default 'registered'
    check (onboarding_status in ('registered', 'email_verified', 'profile_completed', 'birth_profile_completed', 'active')),
  terms_accepted_at timestamptz,
  terms_version text,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table profiles add column if not exists display_name text;
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists auth_provider text;
alter table profiles add column if not exists onboarding_status text not null default 'registered';
alter table profiles add column if not exists terms_accepted_at timestamptz;
alter table profiles add column if not exists terms_version text;
alter table profiles add column if not exists last_login_at timestamptz;
alter table profiles add column if not exists updated_at timestamptz not null default now();
alter table profiles drop constraint if exists profiles_onboarding_status_check;
alter table profiles
  add constraint profiles_onboarding_status_check
  check (onboarding_status in ('registered', 'email_verified', 'profile_completed', 'birth_profile_completed', 'active'));

create table if not exists birth_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  birth_date date not null,
  birth_time time,
  birth_time_unknown boolean not null default false,
  birth_utc_offset_minutes integer check (birth_utc_offset_minutes between -840 and 840),
  birth_place text,
  birth_place_formatted text,
  birth_place_country text,
  birth_place_country_code text,
  birth_place_region text,
  birth_place_city text,
  birth_place_result_type text,
  birth_place_provider text not null default 'manual',
  birth_place_provider_id text,
  birth_place_confidence numeric,
  birth_place_provenance_status text not null default 'needs_review'
    check (birth_place_provenance_status in ('needs_review', 'verified')),
  latitude numeric,
  longitude numeric,
  timezone text not null default 'Asia/Shanghai',
  birth_place_timezone_source text not null default 'manual',
  true_solar_time time,
  true_solar_offset_minutes integer,
  true_solar_method text not null default 'none',
  time_calibration_notes jsonb not null default '[]'::jsonb,
  gender text,
  focus_area text not null check (focus_area in ('career', 'love', 'wealth', 'self')),
  tone_preference text not null default 'professional_hardcore' check (tone_preference in ('professional_hardcore')),
  constraint birth_profiles_verified_place_provenance_check check (
    birth_place_provenance_status <> 'verified'
    or (
      birth_place_provider in ('catalog', 'geoapify')
      and birth_place_provider_id is not null
      and birth_place_confidence is not null
      and latitude is not null
      and longitude is not null
      and birth_place_timezone_source = 'coordinates_tz_lookup_v1'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table birth_profiles add column if not exists timezone text not null default 'Asia/Shanghai';
alter table birth_profiles add column if not exists birth_place_provenance_status text not null default 'needs_review';

create table if not exists natal_charts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  birth_profile_id uuid not null references birth_profiles(id) on delete cascade,
  bazi_json jsonb not null,
  ziwei_json jsonb not null,
  five_elements_json jsonb not null,
  ten_gods_json jsonb not null,
  palace_json jsonb not null,
  sihua_json jsonb not null,
  pattern_json jsonb not null,
  timing_base_json jsonb not null,
  user_facing_zh_json jsonb not null,
  engine_version text not null,
  generation_source text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, birth_profile_id)
);

create index if not exists natal_charts_user_id_idx on natal_charts(user_id);
create index if not exists natal_charts_birth_profile_id_idx on natal_charts(birth_profile_id);

create table if not exists daily_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  birth_profile_id uuid not null references birth_profiles(id) on delete cascade,
  natal_chart_id uuid references natal_charts(id) on delete cascade,
  reading_date date not null,
  theme text,
  summary text,
  suitable jsonb not null default '[]'::jsonb,
  avoid jsonb not null default '[]'::jsonb,
  career jsonb not null default '{}'::jsonb,
  wealth jsonb not null default '{}'::jsonb,
  relationship jsonb not null default '{}'::jsonb,
  health jsonb not null default '{}'::jsonb,
  action_advice text,
  risk_warning text,
  raw_json jsonb not null default '{}'::jsonb,
  access_level text not null default 'full' check (access_level in ('preview', 'full')),
  preview_json jsonb not null default '{}'::jsonb,
  full_json jsonb,
  raw_cn_reading text not null,
  logic_summary_json jsonb not null,
  user_facing_zh_json jsonb not null,
  user_facing_en_json jsonb,
  generation_source text not null,
  engine_version text not null default 'legacy',
  created_at timestamptz not null default now(),
  generated_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, reading_date)
);

alter table daily_readings add column if not exists natal_chart_id uuid references natal_charts(id) on delete cascade;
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
alter table daily_readings add column if not exists access_level text not null default 'full' check (access_level in ('preview', 'full'));
alter table daily_readings add column if not exists preview_json jsonb not null default '{}'::jsonb;
alter table daily_readings add column if not exists full_json jsonb;
alter table daily_readings add column if not exists engine_version text not null default 'legacy';
alter table daily_readings add column if not exists created_at timestamptz not null default now();
alter table daily_readings add column if not exists updated_at timestamptz not null default now();

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  anonymous_id text,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table birth_profiles enable row level security;
alter table natal_charts enable row level security;
alter table daily_readings enable row level security;
alter table events enable row level security;

drop policy if exists "profiles own rows" on profiles;
create policy "profiles own rows" on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "birth profiles own rows" on birth_profiles;
create policy "birth profiles own rows" on birth_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "natal charts own rows" on natal_charts;
create policy "natal charts own rows" on natal_charts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "daily readings own rows" on daily_readings;
create policy "daily readings own rows" on daily_readings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "events insertable" on events;
create policy "events insertable" on events
  for insert with check (true);

drop policy if exists "events own rows readable" on events;
create policy "events own rows readable" on events
  for select using (auth.uid() = user_id);

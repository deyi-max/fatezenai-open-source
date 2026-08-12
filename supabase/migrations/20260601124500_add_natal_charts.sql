alter table birth_profiles
  add column if not exists timezone text not null default 'Asia/Shanghai';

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

alter table natal_charts enable row level security;

drop policy if exists "natal charts own rows" on natal_charts;
create policy "natal charts own rows" on natal_charts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

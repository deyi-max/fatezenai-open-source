alter table daily_readings
  add column if not exists natal_chart_id uuid references natal_charts(id) on delete cascade,
  add column if not exists access_level text not null default 'preview'
    check (access_level in ('preview', 'full')),
  add column if not exists preview_json jsonb not null default '{}'::jsonb,
  add column if not exists full_json jsonb,
  add column if not exists engine_version text not null default 'legacy',
  add column if not exists updated_at timestamptz not null default now();

create index if not exists daily_readings_natal_chart_id_idx on daily_readings(natal_chart_id);

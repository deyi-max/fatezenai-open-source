alter table daily_readings add column if not exists created_at timestamptz not null default now();

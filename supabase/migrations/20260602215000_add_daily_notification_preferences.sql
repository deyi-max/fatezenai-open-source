create table if not exists notification_preferences (
  user_id uuid primary key references profiles(id) on delete cascade,
  daily_email_enabled boolean not null default false,
  email text,
  timezone text not null default 'Asia/Shanghai',
  delivery_hour_local int not null default 8 check (delivery_hour_local between 0 and 23),
  last_sent_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  channel text not null check (channel in ('daily_email')),
  delivery_date date not null,
  status text not null check (status in ('sent', 'failed')),
  provider text,
  provider_message_id text,
  error_message text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, channel, delivery_date)
);

alter table notification_preferences enable row level security;
alter table notification_deliveries enable row level security;

drop policy if exists "notification preferences own rows" on notification_preferences;
create policy "notification preferences own rows" on notification_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "notification deliveries own rows" on notification_deliveries;
create policy "notification deliveries own rows" on notification_deliveries
  for select using (auth.uid() = user_id);

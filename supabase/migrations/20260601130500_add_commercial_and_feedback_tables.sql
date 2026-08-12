alter table subscriptions
  add column if not exists stripe_price_id text,
  add column if not exists current_period_start timestamptz,
  add column if not exists current_period_end timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false;

create table if not exists entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  has_daily_full boolean not null default false,
  has_monthly_reading boolean not null default false,
  has_yearly_reading boolean not null default false,
  monthly_ask_credits int not null default 0,
  purchased_credits int not null default 0,
  used_credits int not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists ask_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  birth_profile_id uuid not null references birth_profiles(id) on delete cascade,
  natal_chart_id uuid not null references natal_charts(id) on delete cascade,
  question_type text not null check (
    question_type in ('career', 'love', 'wealth', 'location', 'relationship', 'family', 'decision', 'self', 'other')
  ),
  question_text text not null,
  context_json jsonb not null default '{}'::jsonb,
  answer_json jsonb not null,
  price_type text not null check (
    price_type in ('subscription_credit', 'purchased_credit', 'single_purchase', 'free_trial')
  ),
  credits_used int not null default 0,
  generation_source text not null,
  created_at timestamptz not null default now()
);

create table if not exists reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  reading_id uuid not null references daily_readings(id) on delete cascade,
  reading_date date not null,
  accuracy_rating text not null check (
    accuracy_rating in ('not_accurate', 'slightly_accurate', 'mostly_accurate', 'surprisingly_accurate')
  ),
  mood text check (
    mood in ('stable', 'anxious', 'tired', 'excited', 'low', 'confused', 'calm', 'stressed')
  ),
  journal_note text,
  personalization_signal_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, reading_date)
);

alter table entitlements enable row level security;
alter table ask_sessions enable row level security;
alter table reflections enable row level security;

drop policy if exists "entitlements own rows" on entitlements;
create policy "entitlements own rows" on entitlements
  for select using (auth.uid() = user_id);

drop policy if exists "ask sessions own rows" on ask_sessions;
create policy "ask sessions own rows" on ask_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reflections own rows" on reflections;
create policy "reflections own rows" on reflections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

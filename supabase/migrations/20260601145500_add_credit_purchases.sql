create table if not exists credit_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  stripe_checkout_session_id text not null unique,
  stripe_payment_intent_id text,
  product text not null check (
    product in ('ask_basic', 'ask_deep', 'ask_yearly_direction')
  ),
  credits int not null check (credits > 0),
  amount_total int,
  currency text,
  status text not null,
  created_at timestamptz not null default now()
);

create index if not exists credit_purchases_user_id_idx on credit_purchases(user_id);

alter table credit_purchases enable row level security;

drop policy if exists "credit purchases own rows" on credit_purchases;
create policy "credit purchases own rows" on credit_purchases
  for select using (auth.uid() = user_id);

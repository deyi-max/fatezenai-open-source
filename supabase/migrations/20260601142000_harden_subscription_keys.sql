create unique index if not exists subscriptions_user_id_key on subscriptions(user_id);
create unique index if not exists subscriptions_stripe_subscription_id_key
  on subscriptions(stripe_subscription_id)
  where stripe_subscription_id is not null;

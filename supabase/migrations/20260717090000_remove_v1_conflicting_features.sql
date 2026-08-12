-- V2.4 cleanup. Back up any legacy commercial or feedback data before deployment.
-- This migration intentionally removes V1-incompatible database objects.

drop function if exists consume_ask_credit_and_create_session(uuid, uuid, uuid, text, text, jsonb, jsonb, text);
drop function if exists create_free_daily_ask_session(uuid, uuid, uuid, text, text, jsonb, jsonb, text);
drop function if exists sync_purchased_ask_credits(uuid);

drop table if exists notification_deliveries cascade;
drop table if exists notification_preferences cascade;
drop table if exists reflections cascade;
drop table if exists credit_purchases cascade;
drop table if exists ask_sessions cascade;
drop table if exists entitlements cascade;
drop table if exists subscriptions cascade;
drop table if exists ming_profiles cascade;

drop function if exists sync_ask_session_goal_fields();

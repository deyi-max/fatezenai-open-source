alter table notification_preferences
  add column if not exists unsubscribe_token text;

update notification_preferences
set unsubscribe_token = encode(gen_random_bytes(24), 'hex')
where unsubscribe_token is null;

alter table notification_preferences
  alter column unsubscribe_token set default encode(gen_random_bytes(24), 'hex');

alter table notification_preferences
  alter column unsubscribe_token set not null;

create unique index if not exists notification_preferences_unsubscribe_token_key
  on notification_preferences (unsubscribe_token);

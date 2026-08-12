alter table notification_preferences
  add column if not exists delivery_minute_local int not null default 0 check (delivery_minute_local between 0 and 59);

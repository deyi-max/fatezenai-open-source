alter table profiles add column if not exists terms_accepted_at timestamptz;
alter table profiles add column if not exists terms_version text;
alter table profiles add column if not exists last_login_at timestamptz;

alter table profiles alter column onboarding_status set default 'registered';

alter table profiles drop constraint if exists profiles_onboarding_status_check;
alter table profiles
  add constraint profiles_onboarding_status_check
  check (
    onboarding_status in (
      'pending',
      'registered',
      'email_verified',
      'profile_completed',
      'birth_profile_completed',
      'natal_chart_completed',
      'active'
    )
  );

update profiles
set onboarding_status = 'registered',
    updated_at = now()
where onboarding_status = 'pending';

update profiles
set onboarding_status = 'active',
    updated_at = now()
where onboarding_status = 'natal_chart_completed';

alter table profiles alter column onboarding_status set default 'registered';

alter table profiles drop constraint if exists profiles_onboarding_status_check;
alter table profiles
  add constraint profiles_onboarding_status_check
  check (
    onboarding_status in (
      'registered',
      'email_verified',
      'profile_completed',
      'birth_profile_completed',
      'active'
    )
  );

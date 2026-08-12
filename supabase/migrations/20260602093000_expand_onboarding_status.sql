alter table profiles drop constraint if exists profiles_onboarding_status_check;

update profiles
set onboarding_status = 'birth_profile_completed'
where onboarding_status = 'profile_completed';

alter table profiles
  add constraint profiles_onboarding_status_check
  check (onboarding_status in ('pending', 'birth_profile_completed', 'natal_chart_completed'));

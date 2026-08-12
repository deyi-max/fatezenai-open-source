alter table public.birth_profiles
  add column if not exists birth_place_provenance_status text not null default 'needs_review';

alter table public.birth_profiles
  drop constraint if exists birth_profiles_birth_place_provenance_status_check;

alter table public.birth_profiles
  add constraint birth_profiles_birth_place_provenance_status_check
  check (birth_place_provenance_status in ('needs_review', 'verified'));

alter table public.birth_profiles
  drop constraint if exists birth_profiles_verified_place_provenance_check;

alter table public.birth_profiles
  add constraint birth_profiles_verified_place_provenance_check
  check (
    birth_place_provenance_status <> 'verified'
    or (
      birth_place_provider in ('catalog', 'geoapify')
      and birth_place_provider_id is not null
      and birth_place_confidence is not null
      and latitude is not null
      and longitude is not null
      and birth_place_timezone_source = 'coordinates_tz_lookup_v1'
    )
  );

comment on column public.birth_profiles.birth_place_provenance_status is
  'Existing rows remain needs_review. Only server-verified provider, coordinates and timezone inputs may be written as verified.';

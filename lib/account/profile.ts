import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { verifyStoredBirthPlaceProvenance } from "@/lib/geo/birth-place-provenance";

export type AccountProfile = {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  auth_provider: string | null;
  timezone: string;
  locale: string;
  onboarding_status:
    | "registered"
    | "email_verified"
    | "profile_completed"
    | "birth_profile_completed"
    | "active";
  terms_accepted_at: string | null;
  terms_version: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BirthProfileRow = {
  id: string;
  user_id: string;
  birth_date: string;
  birth_time: string | null;
  birth_time_unknown: boolean;
  birth_utc_offset_minutes: number | null;
  birth_place: string;
  birth_place_formatted: string | null;
  birth_place_country: string | null;
  birth_place_country_code: string | null;
  birth_place_region: string | null;
  birth_place_city: string | null;
  birth_place_result_type: string | null;
  birth_place_provider: "manual" | "catalog" | "geoapify";
  birth_place_provider_id: string | null;
  birth_place_confidence: number | null;
  birth_place_provenance_status: "needs_review" | "verified";
  timezone: string;
  birth_place_timezone_source: string;
  latitude: number | null;
  longitude: number | null;
  true_solar_time: string | null;
  true_solar_offset_minutes: number | null;
  true_solar_method: string;
  time_calibration_notes: unknown[];
  gender: string | null;
  focus_area: "career" | "love" | "wealth" | "self";
  tone_preference: "professional_hardcore";
  created_at: string;
  updated_at: string;
};

export type NatalChartRow = {
  id: string;
  user_id: string;
  birth_profile_id: string;
  bazi_json: Record<string, unknown>;
  ziwei_json: Record<string, unknown>;
  five_elements_json: Record<string, unknown>;
  ten_gods_json: Record<string, unknown>;
  palace_json: unknown[];
  sihua_json: Record<string, unknown>;
  pattern_json: Record<string, unknown>;
  timing_base_json: Record<string, unknown>;
  user_facing_zh_json: Record<string, unknown>;
  engine_version: string;
  generation_source: string;
  created_at: string;
  updated_at: string;
};

export function verifyBirthProfileRowProvenance(birthProfile: BirthProfileRow) {
  return verifyStoredBirthPlaceProvenance({
    provider: birthProfile.birth_place_provider,
    providerId: birthProfile.birth_place_provider_id,
    confidence: birthProfile.birth_place_confidence,
    provenanceStatus: birthProfile.birth_place_provenance_status,
    latitude: birthProfile.latitude,
    longitude: birthProfile.longitude,
    timezone: birthProfile.timezone,
    timezoneSource: birthProfile.birth_place_timezone_source,
  });
}

export async function ensureProfile(supabase: SupabaseClient, user: User) {
  const primaryIdentity = user.identities?.[0]?.provider ?? "email";
  const metadata = user.user_metadata ?? {};
  const now = new Date().toISOString();
  const displayName =
    typeof metadata.display_name === "string"
      ? metadata.display_name
      : typeof metadata.full_name === "string"
        ? metadata.full_name
        : null;
  const avatarUrl = typeof metadata.avatar_url === "string" ? metadata.avatar_url : null;
  const { data: existing, error: existingError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existingError) throw existingError;

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? null,
        display_name: existing?.display_name ?? displayName ?? null,
        avatar_url: avatarUrl ?? existing?.avatar_url ?? null,
        auth_provider: primaryIdentity,
        timezone: existing?.timezone ?? "UTC",
        locale: "zh-CN",
        onboarding_status: existing?.onboarding_status ?? (user.email_confirmed_at ? "email_verified" : "registered"),
        terms_accepted_at:
          existing?.terms_accepted_at ??
          (metadata.terms_accepted === true ? now : null),
        terms_version:
          existing?.terms_version ??
          (typeof metadata.terms_version === "string" ? metadata.terms_version : null),
        last_login_at: now,
        updated_at: now,
      },
      { onConflict: "id" },
    )
    .select("*")
    .single();

  if (error) throw error;
  return data as AccountProfile;
}

export async function getLatestBirthProfile(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("birth_profiles")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as BirthProfileRow | null;
}

export async function getLatestNatalChart(
  supabase: SupabaseClient,
  userId: string,
  birthProfileId: string,
) {
  const { data, error } = await supabase
    .from("natal_charts")
    .select("*")
    .eq("user_id", userId)
    .eq("birth_profile_id", birthProfileId)
    .maybeSingle();

  if (error) throw error;
  return data as NatalChartRow | null;
}

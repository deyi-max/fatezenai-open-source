import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiError, apiOk } from "@/lib/api/responses";
import { ensureProfile, getLatestBirthProfile } from "@/lib/account/profile";
import { birthProfileSchema } from "@/lib/validation/birth-profile";
import {
  LocalDateTimeResolutionError,
  resolveLocalDateTime,
} from "@/lib/fortune/local-date-time";
import {
  BirthPlaceProvenanceError,
  canonicalizeTimeZone,
  verifyBirthPlaceSubmission,
} from "@/lib/geo/birth-place-provenance";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录", 401);
  }

  try {
    await ensureProfile(supabase, user);
    const birthProfile = await getLatestBirthProfile(supabase, user.id);
    return apiOk({ birthProfile });
  } catch (readError) {
    return apiError(
      "DATABASE_ERROR",
      readError instanceof Error ? readError.message : "命理档案读取失败",
      500,
    );
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    birthProfile?: unknown;
    accountTimezone?: unknown;
  };
  const parsed = birthProfileSchema.safeParse(body.birthProfile ?? body);

  if (!parsed.success) {
    return apiError("BAD_REQUEST", parsed.error.issues[0]?.message ?? "参数错误", 400);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录后再保存命理档案", 401);
  }

  if (user.email && !user.email_confirmed_at) {
    return apiError("EMAIL_NOT_CONFIRMED", "请先到邮箱点击确认链接，再建立正式命理档案。", 403);
  }

  try {
    const profile = await ensureProfile(supabase, user);
    const birthProfile = parsed.data;
    const placeProvenance = verifyBirthPlaceSubmission({
      provider: birthProfile.birthPlaceProvider,
      providerId: birthProfile.birthPlaceProviderId,
      confidence: birthProfile.birthPlaceConfidence,
      latitude: birthProfile.latitude,
      longitude: birthProfile.longitude,
      timezone: birthProfile.timezone,
    });
    const birthTimeResolution =
      birthProfile.birthTimeUnknown || !birthProfile.birthTime
        ? null
        : resolveLocalDateTime({
            date: birthProfile.birthDate,
            time: birthProfile.birthTime,
            timezone: placeProvenance.timezone,
            selectedOffsetMinutes: birthProfile.birthUtcOffsetMinutes,
          });
    const existing = await getLatestBirthProfile(supabase, user.id);
    const values = {
      user_id: user.id,
      birth_date: birthProfile.birthDate,
      birth_time: birthProfile.birthTimeUnknown ? null : birthProfile.birthTime,
      birth_time_unknown: birthProfile.birthTimeUnknown,
      birth_utc_offset_minutes:
        birthTimeResolution?.effectiveOffsetMinutes ?? null,
      birth_place: birthProfile.birthPlace,
      birth_place_formatted: birthProfile.birthPlaceFormatted ?? birthProfile.birthPlace,
      birth_place_country: birthProfile.birthPlaceCountry ?? null,
      birth_place_country_code: birthProfile.birthPlaceCountryCode ?? null,
      birth_place_region: birthProfile.birthPlaceRegion ?? null,
      birth_place_city: birthProfile.birthPlaceCity ?? null,
      birth_place_result_type: birthProfile.birthPlaceResultType ?? null,
      birth_place_provider: birthProfile.birthPlaceProvider ?? "manual",
      birth_place_provider_id: birthProfile.birthPlaceProviderId ?? null,
      birth_place_confidence: birthProfile.birthPlaceConfidence ?? null,
      birth_place_provenance_status: placeProvenance.provenanceStatus,
      latitude: birthProfile.latitude ?? null,
      longitude: birthProfile.longitude ?? null,
      timezone: placeProvenance.timezone,
      birth_place_timezone_source: placeProvenance.timezoneSource,
      gender: birthProfile.gender || null,
      focus_area: birthProfile.focusArea,
      tone_preference: "professional_hardcore",
      updated_at: new Date().toISOString(),
    };

    const query = existing
      ? supabase.from("birth_profiles").update(values).eq("id", existing.id)
      : supabase.from("birth_profiles").insert(values);

    const { data: savedBirthProfile, error: saveError } = await query.select("*").single();
    if (saveError || !savedBirthProfile) {
      throw saveError ?? new Error("命理档案保存失败");
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        timezone:
          typeof body.accountTimezone === "string"
            ? canonicalizeTimeZone(body.accountTimezone) ?? profile.timezone
            : profile.timezone,
        onboarding_status: "birth_profile_completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profileError) throw profileError;

    return apiOk({ birthProfile: savedBirthProfile });
  } catch (saveError) {
    if (saveError instanceof BirthPlaceProvenanceError) {
      return apiError("BIRTH_PLACE_REVIEW_REQUIRED", saveError.message, 409);
    }
    if (saveError instanceof LocalDateTimeResolutionError) {
      return apiError("BIRTH_TIME_CORRECTION_REQUIRED", saveError.message, 409);
    }
    return apiError(
      "DATABASE_ERROR",
      saveError instanceof Error ? saveError.message : "命理档案保存失败",
      500,
    );
  }
}

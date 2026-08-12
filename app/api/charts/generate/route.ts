import { apiError, apiOk } from "@/lib/api/responses";
import {
  ensureProfile,
  getLatestBirthProfile,
  getLatestNatalChart,
  verifyBirthProfileRowProvenance,
  type BirthProfileRow,
  type NatalChartRow,
} from "@/lib/account/profile";
import { FORTUNE_ENGINE_VERSION, generateNatalChart } from "@/lib/fortune/generate-natal-chart";
import {
  IncompleteBirthDetailsError,
  InvalidBirthGenderError,
  normalizeBirthGender,
} from "@/lib/fortune/birth-input-reliability";
import { mapNatalChartRow } from "@/lib/fortune/map-natal-chart";
import type { FortuneBirthInput } from "@/lib/fortune/types";
import { LocalDateTimeResolutionError } from "@/lib/fortune/local-date-time";
import { BirthPlaceProvenanceError } from "@/lib/geo/birth-place-provenance";
import { buildBirthUncertaintyEnvelope } from "@/lib/fortune/birth-uncertainty";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录", 401);
  }

  let force = false;
  let birthInput: FortuneBirthInput | null = null;
  try {
    const body = (await request.json()) as { force?: boolean };
    force = Boolean(body.force);
  } catch {
    force = false;
  }

  try {
    await ensureProfile(supabase, user);
    const birthProfile = await getLatestBirthProfile(supabase, user.id);

    if (!birthProfile) {
      return apiError("BIRTH_PROFILE_REQUIRED", "请先建立出生档案", 409);
    }
    verifyBirthProfileRowProvenance(birthProfile);

    const existingChart = await getLatestNatalChart(supabase, user.id, birthProfile.id);
    if (
      existingChart &&
      existingChart.engine_version === FORTUNE_ENGINE_VERSION &&
      Date.parse(existingChart.updated_at) >= Date.parse(birthProfile.updated_at) &&
      !force
    ) {
      await markNatalChartCompleted(supabase, user.id);
      return apiOk({ chart: mapNatalChartRow(existingChart), created: false });
    }

    birthInput = mapBirthProfileToFortuneInput(birthProfile);
    const chart = generateNatalChart({
      birthProfileId: birthProfile.id,
      birth: birthInput,
    });

    const values = {
      user_id: user.id,
      birth_profile_id: birthProfile.id,
      bazi_json: chart.bazi,
      ziwei_json: chart.ziwei,
      five_elements_json: chart.fiveElements,
      ten_gods_json: chart.tenGods,
      palace_json: chart.palace,
      sihua_json: chart.sihua,
      pattern_json: chart.pattern,
      timing_base_json: chart.timingBase,
      user_facing_zh_json: chart.userFacingZh,
      engine_version: chart.engineVersion,
      generation_source: chart.generationSource,
      updated_at: new Date().toISOString(),
    };

    const { data: savedChart, error: saveError } = await supabase
      .from("natal_charts")
      .upsert(values, { onConflict: "user_id,birth_profile_id" })
      .select("*")
      .single();

    if (saveError || !savedChart) {
      return apiError(
        "DATABASE_ERROR",
        saveError?.message ?? "基础命盘保存失败",
        500,
      );
    }

    await supabase
      .from("birth_profiles")
      .update({
        true_solar_time: chart.bazi.calendar.trueSolarTime,
        true_solar_offset_minutes: chart.bazi.calendar.trueSolarOffsetMinutes,
        true_solar_method: chart.bazi.calendar.trueSolarMethod ?? "none",
        time_calibration_notes: chart.bazi.calendar.timeCalibrationNotes ?? [],
        updated_at: new Date().toISOString(),
      })
      .eq("id", birthProfile.id)
      .eq("user_id", user.id);

    await markNatalChartCompleted(supabase, user.id);

    return apiOk({ chart: mapNatalChartRow(savedChart as NatalChartRow), created: !existingChart });
  } catch (chartError) {
    if (chartError instanceof IncompleteBirthDetailsError) {
      const uncertainty = birthInput
        ? safelySummarizeBirthUncertainty(birthInput)
        : null;
      return apiError(
        chartError.code,
        chartError.message,
        409,
        { ...chartError.diagnostic, uncertainty },
      );
    }
    if (chartError instanceof InvalidBirthGenderError) {
      return apiError(chartError.code, chartError.message, 409, {
        rawValue: chartError.rawValue,
        handling: "rejected",
      });
    }
    if (chartError instanceof BirthPlaceProvenanceError) {
      return apiError("BIRTH_PLACE_REVIEW_REQUIRED", chartError.message, 409);
    }
    if (chartError instanceof LocalDateTimeResolutionError) {
      return apiError(
        "BIRTH_TIME_CORRECTION_REQUIRED",
        chartError.message,
        409,
      );
    }
    return apiError(
      "CHART_GENERATION_FAILED",
      chartError instanceof Error ? chartError.message : "基础命盘生成失败",
      500,
    );
  }
}

function summarizeBirthUncertainty(
  envelope: ReturnType<typeof buildBirthUncertaintyEnvelope>,
) {
  return {
    status: envelope.status,
    candidateCount: envelope.candidateCount,
    stable: envelope.stable,
    candidateSets: envelope.candidateSets,
    ziweiCandidateSets: envelope.ziweiCandidateSets,
    omittedFields: envelope.omittedFields,
    canGenerateSingleCompleteChart: envelope.canGenerateSingleCompleteChart,
    coverage: envelope.coverage,
  };
}

function safelySummarizeBirthUncertainty(input: FortuneBirthInput) {
  try {
    return summarizeBirthUncertainty(buildBirthUncertaintyEnvelope(input));
  } catch (error) {
    return {
      status: "unresolvable" as const,
      candidateCount: 0,
      stable: {},
      candidateSets: null,
      ziweiCandidateSets: null,
      omittedFields: [
        ...(input.birthTimeUnknown || !input.birthTime ? ["birthTime" as const] : []),
        ...(!input.gender ? ["gender" as const] : []),
      ],
      canGenerateSingleCompleteChart: false,
      coverage: null,
      diagnosticError:
        error instanceof Error ? error.message : "候选范围暂时无法计算。",
    };
  }
}

async function markNatalChartCompleted(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
) {
  const { error } = await supabase
    .from("profiles")
    .update({
      onboarding_status: "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}

function mapBirthProfileToFortuneInput(
  birthProfile: BirthProfileRow,
): FortuneBirthInput {
  return {
    birthDate: birthProfile.birth_date,
    birthTime: birthProfile.birth_time,
    birthTimeUnknown: birthProfile.birth_time_unknown,
    birthUtcOffsetMinutes: birthProfile.birth_utc_offset_minutes,
    birthPlace: birthProfile.birth_place,
    birthPlaceFormatted: birthProfile.birth_place_formatted,
    latitude: birthProfile.latitude,
    longitude: birthProfile.longitude,
    timezone: birthProfile.timezone,
    gender: normalizeBirthGender(birthProfile.gender),
    focusArea: birthProfile.focus_area,
  };
}

import { apiError, apiOk } from "@/lib/api/responses";
import {
  ensureProfile,
  getLatestBirthProfile,
  getLatestNatalChart,
  verifyBirthProfileRowProvenance,
} from "@/lib/account/profile";
import { mapNatalChartRow } from "@/lib/fortune/map-natal-chart";
import { FORTUNE_ENGINE_VERSION } from "@/lib/fortune/generate-natal-chart";
import { BirthPlaceProvenanceError } from "@/lib/geo/birth-place-provenance";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

    if (!birthProfile) {
      return apiError("BIRTH_PROFILE_REQUIRED", "请先建立出生档案", 409);
    }
    verifyBirthProfileRowProvenance(birthProfile);

    const chart = await getLatestNatalChart(supabase, user.id, birthProfile.id);
    if (!chart) {
      return apiError("CHART_NOT_FOUND", "基础命盘尚未生成", 404);
    }
    const calculationStatus = (
      chart.ziwei_json as { calculationStatus?: unknown }
    ).calculationStatus;
    if (
      chart.engine_version !== FORTUNE_ENGINE_VERSION ||
      Date.parse(chart.updated_at) < Date.parse(birthProfile.updated_at) ||
      calculationStatus !== "exact"
    ) {
      return apiError(
        "CHART_REGENERATION_REQUIRED",
        "出生资料或排盘规则已经更新，请重新生成基础命盘。",
        409,
      );
    }

    return apiOk({ chart: mapNatalChartRow(chart) });
  } catch (readError) {
    if (readError instanceof BirthPlaceProvenanceError) {
      return apiError("BIRTH_PLACE_REVIEW_REQUIRED", readError.message, 409);
    }
    return apiError(
      "DATABASE_ERROR",
      readError instanceof Error ? readError.message : "基础命盘读取失败",
      500,
    );
  }
}

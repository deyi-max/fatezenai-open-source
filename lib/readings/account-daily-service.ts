import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  ensureProfile,
  getLatestBirthProfile,
  getLatestNatalChart,
  verifyBirthProfileRowProvenance,
} from "@/lib/account/profile";
import { buildDailyExpressionContext } from "@/lib/expression/context";
import { maybeEnhanceDailyExpression } from "@/lib/expression/llm";
import { mapNatalChartRow } from "@/lib/fortune/map-natal-chart";
import { FORTUNE_ENGINE_VERSION } from "@/lib/fortune/generate-natal-chart";
import {
  assertExactBirthDetails,
  assertNatalChartEligibleForDaily,
  IncompleteBirthDetailsError,
  InvalidBirthGenderError,
  normalizeBirthGender,
} from "@/lib/fortune/birth-input-reliability";
import {
  accountDailyToLegacyUserFacing,
  DAILY_READING_ENGINE_VERSION,
  generateAccountDailyReading,
  hasSameDailyTimingSegment,
} from "@/lib/readings/daily-account-reading";
import {
  getIsoDateInTimeZone,
  resolveDailyCalculationLocalDateTime,
  resolveDailyDateAccess,
  type DailyDateAccess,
} from "@/lib/readings/date-access";
import { mapDailyReadingRow, type DailyReadingRow } from "@/lib/readings/map-daily-reading-row";
import type { AccountDailyReading, DailyFullJson } from "@/lib/readings/types";
import { BirthPlaceProvenanceError } from "@/lib/geo/birth-place-provenance";
import { buildDailyUncertaintyEnvelope } from "@/lib/readings/daily-uncertainty";
import type { FortuneBirthInput } from "@/lib/fortune/types";

export type AccountDailyReadingResult = {
  reading: AccountDailyReading;
  dateAccess: DailyDateAccess;
  legacy: ReturnType<typeof toLegacyReading>;
};

export async function generateOrLoadAccountDailyReading({
  supabase,
  userId,
  date,
  requestedDate,
  user,
}: {
  supabase: SupabaseClient;
  userId: string;
  date?: Date;
  requestedDate?: string;
  user?: User;
}): Promise<AccountDailyReadingResult> {
  const accountProfile = user
    ? await ensureProfile(supabase, user)
    : await loadAccountProfile(supabase, userId);
  const birthProfile = await getLatestBirthProfile(supabase, userId);

  if (!birthProfile) throw new DailyReadingRequirementError("BIRTH_PROFILE_REQUIRED", "请先建立出生档案");
  try {
    verifyBirthProfileRowProvenance(birthProfile);
  } catch (error) {
    if (!(error instanceof BirthPlaceProvenanceError)) throw error;
    throw new DailyReadingRequirementError(
      "BIRTH_PLACE_REVIEW_REQUIRED",
      error.message,
    );
  }

  const requestInstant = date ?? new Date();
  const accountTimezone = accountProfile?.timezone ?? "UTC";
  const dateKey = resolveRequestedDailyDateKey({
    requestedDate,
    date: requestInstant,
    timezone: accountTimezone,
  });
  const today = getIsoDateInTimeZone(requestInstant, accountTimezone);
  const dateAccess = resolveDailyDateAccess({ requestedDate: dateKey, today });

  if (!dateAccess.canView) {
    throw new DailyReadingRequirementError(
      dateAccess.blockedReason === "future_not_supported" ? "DAILY_FUTURE_NOT_SUPPORTED" : "DAILY_DATE_OUT_OF_RANGE",
      dateAccess.blockedReason === "future_not_supported"
        ? "V1 不提供任意未来日期查询。请查看今天或有限历史记录。"
        : `V1 当前可查看 ${dateAccess.minSelectableDate} 至 ${dateAccess.maxSelectableDate} 的有限历史记录。`,
      403,
    );
  }

  const birth = mapBirthProfileToFortuneInput(birthProfile);
  const localDateTime = resolveDailyCalculationLocalDateTime({
    dateKey,
    today,
    instant: requestInstant,
    timeZone: accountTimezone,
  });
  try {
    assertExactBirthDetails(birth);
  } catch (error) {
    if (
      !(error instanceof IncompleteBirthDetailsError) &&
      !(error instanceof InvalidBirthGenderError)
    ) {
      throw error;
    }
    const uncertainty = error instanceof IncompleteBirthDetailsError
      ? safelyBuildDailyUncertaintyEnvelope({
          birth,
          localDateTime,
          timeZone: accountTimezone,
          instantUtc: dateKey === today ? requestInstant.toISOString() : undefined,
        })
      : null;
    throw new DailyReadingRequirementError(
      "BIRTH_DETAILS_REQUIRED",
      error.message,
      409,
      uncertainty,
    );
  }

  const natalChart = await getLatestNatalChart(supabase, userId, birthProfile.id);
  if (!natalChart) throw new DailyReadingRequirementError("NATAL_CHART_REQUIRED", "请先生成基础命盘");
  if (
    natalChart.engine_version !== FORTUNE_ENGINE_VERSION ||
    Date.parse(natalChart.updated_at) < Date.parse(birthProfile.updated_at) ||
    (natalChart.ziwei_json as { calculationStatus?: unknown }).calculationStatus !== "exact"
  ) {
    throw new DailyReadingRequirementError(
      "NATAL_CHART_REGENERATION_REQUIRED",
      "基础命盘与当前出生资料或规则版本不一致，请先重新生成。",
    );
  }

  const { data: existingReading, error: existingError } = await supabase
    .from("daily_readings")
    .select("*")
    .eq("user_id", userId)
    .eq("reading_date", dateKey)
    .maybeSingle();

  if (existingError) throw existingError;

  const chart = mapNatalChartRow(natalChart);
  assertNatalChartEligibleForDaily(chart);
  const generated = generateAccountDailyReading({
    chart,
    localDateTime,
    instantUtc: dateKey === today ? requestInstant.toISOString() : undefined,
    timeZone: accountTimezone,
    hasFullAccess: true,
  });

  if (
    existingReading &&
    existingReading.engine_version === DAILY_READING_ENGINE_VERSION &&
    Date.parse(existingReading.updated_at) >= Date.parse(natalChart.updated_at)
  ) {
    const existing = mapDailyReadingRow(existingReading as DailyReadingRow);
    if (
      hasSameDailyTimingSegment(
        existing.preview.timing,
        generated.preview.timing,
      )
    ) {
      const reading = attachCurrentMetadata(existing, dateAccess);
      return { reading, dateAccess, legacy: toLegacyReading(reading) };
    }
  }

  if (!generated.preview.timing) throw new Error("Today 缺少流年、流月、流日节律数据");

  const expressionContext = buildDailyExpressionContext({
    chart,
    timing: generated.preview.timing,
    generationSource: generated.generationSource,
  });
  const expressed = await maybeEnhanceDailyExpression({ reading: generated, expressionContext });
  const reading = attachCurrentMetadata(expressed, dateAccess);
  const generatedAt = requestInstant.toISOString();
  const legacyUserFacing = accountDailyToLegacyUserFacing(reading);

  const { data: savedReading, error: saveError } = await supabase
    .from("daily_readings")
    .upsert(
      {
        user_id: userId,
        birth_profile_id: birthProfile.id,
        natal_chart_id: natalChart.id,
        reading_date: reading.readingDate,
        ...buildStructuredDailyReadingFields({ reading, legacyUserFacing, expressionContext, dateAccess }),
        access_level: "full",
        preview_json: reading.preview,
        full_json: reading.full,
        raw_cn_reading: reading.full?.overall.summary ?? reading.preview.oneLine,
        logic_summary_json: {
          theme: reading.full?.theme ?? reading.preview.keyword,
          keyword: reading.preview.keyword,
          dateMode: dateAccess.dateMode,
          dateAccess,
          timing: reading.preview.timing,
          expressionContext,
          expressionLayer: reading.generationSource.includes("+llm_expression") ? "llm" : "local_rules",
        },
        user_facing_zh_json: legacyUserFacing,
        generation_source: reading.generationSource,
        engine_version: reading.engineVersion,
        updated_at: generatedAt,
      },
      { onConflict: "user_id,reading_date" },
    )
    .select("*")
    .single();

  if (saveError || !savedReading) throw saveError ?? new Error("Today 保存失败");

  const saved = attachCurrentMetadata(mapDailyReadingRow(savedReading as DailyReadingRow), dateAccess);
  return { reading: saved, dateAccess, legacy: toLegacyReading(saved) };
}

function safelyBuildDailyUncertaintyEnvelope(input: {
  birth: FortuneBirthInput;
  localDateTime: string;
  timeZone: string;
  instantUtc?: string;
}) {
  try {
    return buildDailyUncertaintyEnvelope(input);
  } catch (error) {
    return {
      status: "unresolvable" as const,
      candidateCount: 0,
      postures: [],
      scoreRange: null,
      consensus: null,
      omittedFactors: ["incomplete_birth_details"],
      canIssueSinglePersonalizedToday: false,
      diagnosticError:
        error instanceof Error ? error.message : "候选 Today 暂时无法计算。",
    };
  }
}

async function loadAccountProfile(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("profiles").select("timezone").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

function resolveRequestedDailyDateKey({ requestedDate, date, timezone }: { requestedDate?: string; date?: Date; timezone: string }) {
  if (requestedDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      throw new DailyReadingRequirementError("DAILY_DATE_INVALID", "日期格式不正确", 400);
    }
    return requestedDate;
  }
  return getIsoDateInTimeZone(date ?? new Date(), timezone);
}

export class DailyReadingRequirementError extends Error {
  constructor(
    public code:
      | "BIRTH_PROFILE_REQUIRED"
      | "BIRTH_DETAILS_REQUIRED"
      | "BIRTH_PLACE_REVIEW_REQUIRED"
      | "NATAL_CHART_REQUIRED"
      | "NATAL_CHART_REGENERATION_REQUIRED"
      | "DAILY_DATE_INVALID"
      | "DAILY_FUTURE_NOT_SUPPORTED"
      | "DAILY_DATE_OUT_OF_RANGE",
    message: string,
    public status = 409,
    public diagnostic?: unknown,
  ) {
    super(message);
  }
}

function mapBirthProfileToFortuneInput(
  birthProfile: NonNullable<Awaited<ReturnType<typeof getLatestBirthProfile>>>,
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

function attachCurrentMetadata(reading: AccountDailyReading, dateAccess: DailyDateAccess): AccountDailyReading {
  if (!reading.full) return reading;
  const full = stripLegacyFields(reading.full);
  return {
    ...reading,
    accessLevel: "full",
    full: {
      ...full,
      historyAccess: {
        canSelectDate: true,
        selectedDate: dateAccess.requestedDate,
        minSelectableDate: dateAccess.minSelectableDate,
        maxSelectableDate: dateAccess.maxSelectableDate,
        pastLookbackDays: dateAccess.pastLookbackDays,
        futureLookaheadDays: 0,
        dateMode: dateAccess.dateMode,
        blockedReason: dateAccess.blockedReason,
      },
      shareCard: {
        title: `FateZen AI Today：${full.theme}`,
        subtitle: full.overall.summary,
        template: "jade_mist_v1",
        privacyLevel: "safe_public",
        includedSections: ["date", "theme", "summary", "firstAction", "risk", "basis", "brand", "disclaimer"],
      },
      lockedSections: [],
      generatedAt: full.generatedAt ?? new Date().toISOString(),
    },
  };
}

function stripLegacyFields(full: DailyFullJson): DailyFullJson {
  const current = { ...(full as DailyFullJson & Record<string, unknown>) };
  delete current.emailBriefing;
  delete current.trend;
  delete current.askRecommendations;
  return current as DailyFullJson;
}

function toLegacyReading(reading: AccountDailyReading) {
  return {
    id: reading.id,
    readingDate: reading.readingDate,
    rawCnReading: reading.full?.overall.summary ?? reading.preview.oneLine,
    logicSummary: {
      theme: reading.full?.theme ?? reading.preview.keyword,
      keyword: reading.preview.keyword,
      accessLevel: reading.accessLevel,
    },
    userFacingZh: accountDailyToLegacyUserFacing(reading),
    generationSource: reading.generationSource,
  };
}

function buildStructuredDailyReadingFields({
  reading,
  legacyUserFacing,
  expressionContext,
  dateAccess,
}: {
  reading: AccountDailyReading;
  legacyUserFacing: ReturnType<typeof accountDailyToLegacyUserFacing>;
  expressionContext: Record<string, unknown>;
  dateAccess: DailyDateAccess;
}) {
  const full = reading.full;
  const preview = reading.preview;
  return {
    theme: full?.theme ?? preview.keyword,
    summary: full?.overall.summary ?? preview.oneLine,
    suitable: full?.yiJi?.suitable ?? full?.do ?? [preview.shortAdvice].filter(Boolean),
    avoid: full?.yiJi?.avoid ?? full?.avoid ?? [preview.riskHint].filter(Boolean),
    career: full?.career ?? {},
    wealth: full?.wealth ?? {},
    relationship: full?.love ?? {},
    health: full?.self ?? {},
    action_advice: full?.action?.firstAction ?? full?.career.bestAction ?? preview.shortAdvice,
    risk_warning: full?.riskReminder ?? preview.riskHint,
    raw_json: { dateMode: dateAccess.dateMode, dateAccess, preview, full, userFacingZh: legacyUserFacing, expressionContext },
  };
}

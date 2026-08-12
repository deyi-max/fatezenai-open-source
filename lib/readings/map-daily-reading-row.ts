import { DAILY_POSTURES, type AccountDailyReading, type DailyFullJson, type DailyPreviewJson } from "@/lib/readings/types";

export type DailyReadingRow = {
  id: string;
  reading_date: string;
  access_level: "preview" | "full";
  preview_json: DailyPreviewJson;
  full_json: DailyFullJson | null;
  generation_source: string;
  engine_version: string;
};

type DailyPostureSource =
  | "daily_readings.full_json.decisionMode"
  | "daily_readings.full_json.decisionMode.posture"
  | "runtime.decisionMode"
  | "runtime.decisionMode.posture";

export type InvalidDailyPostureDiagnostic = {
  originalValue: unknown;
  source: DailyPostureSource;
  readingId?: string;
  timestamp: string;
  environment: string;
  result: "rejected_invalid_posture";
};

export class InvalidDailyPostureError extends Error {
  readonly code = "INVALID_DAILY_POSTURE";
  readonly diagnostic: InvalidDailyPostureDiagnostic;

  constructor(input: Omit<InvalidDailyPostureDiagnostic, "timestamp" | "environment" | "result">) {
    const diagnostic: InvalidDailyPostureDiagnostic = {
      ...input,
      timestamp: new Date().toISOString(),
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
      result: "rejected_invalid_posture",
    };
    super(`Invalid daily posture from ${diagnostic.source}: ${String(diagnostic.originalValue)}`);
    this.name = "InvalidDailyPostureError";
    this.diagnostic = diagnostic;
  }
}

export function mapDailyReadingRow(row: DailyReadingRow): AccountDailyReading {
  const preview = normalizePreview(row.preview_json);
  const full = row.full_json ? normalizeFull(row.full_json, preview.timing, { readingId: row.id }) : null;

  return {
    id: row.id,
    readingDate: row.reading_date,
    accessLevel: full ? "full" : "preview",
    preview,
    full,
    generationSource: row.generation_source,
    engineVersion: row.engine_version,
  };
}

function normalizePreview(preview: DailyPreviewJson): DailyPreviewJson {
  return {
    ...preview,
    unlockPrompt: "V1 完全免费。",
    previewDimension: preview.previewDimension ?? buildLegacyPreviewDimension(preview),
    timing: preview.timing ? normalizeTiming(preview.timing) : undefined,
  };
}

function normalizeFull(
  full: DailyFullJson,
  previewTiming?: DailyPreviewJson["timing"],
  context?: { readingId?: string },
): DailyFullJson {
  const current = { ...(full as DailyFullJson & Record<string, unknown>) };
  delete current.emailBriefing;
  delete current.trend;
  delete current.askRecommendations;
  delete current.timeWindow;
  delete current.timeWindows;
  const normalized = current as DailyFullJson;

  return {
    ...normalized,
    timing: normalizeTiming(normalized.timing ?? previewTiming),
    decisionMode: normalizeDecisionMode(normalized.decisionMode, {
      readingId: context?.readingId,
      source: "daily_readings.full_json.decisionMode",
    }),
    glossaryTerms: normalized.glossaryTerms ?? buildLegacyGlossaryTerms(normalized, previewTiming),
    signal: normalized.signal ?? buildLegacySignal(normalized),
    action: normalized.action ?? buildLegacyAction(normalized),
    dimensions: normalizeDimensions(normalized.dimensions ?? buildLegacyDimensions(normalized)),
    yiJi: normalized.yiJi ?? { suitable: normalized.do ?? [], avoid: normalized.avoid ?? [] },
    structuredBasis: normalized.structuredBasis ?? buildLegacyStructuredBasis(normalized, previewTiming),
    historyAccess: normalized.historyAccess ?? buildLegacyHistoryAccess(normalized),
    shareCard: buildLegacyShareCard(normalized),
    lockedSections: [],
    generatedAt: normalized.generatedAt ?? "",
    calibrationHints: [],
    basis: (normalized.basis ?? []).filter((item) => item.label !== "反馈校准"),
  };
}

export function normalizeDecisionMode(
  value: DailyFullJson["decisionMode"] | undefined,
  context?: { readingId?: string; source?: Extract<DailyPostureSource, "daily_readings.full_json.decisionMode" | "runtime.decisionMode"> },
): DailyFullJson["decisionMode"] {
  const source = context?.source ?? "runtime.decisionMode";
  if (!value) {
    throw new InvalidDailyPostureError({
      originalValue: value ?? null,
      source,
      readingId: context?.readingId,
    });
  }

  const posture = (value as { posture?: unknown }).posture;
  if (typeof posture === "string" && DAILY_POSTURES.includes(posture as DailyFullJson["decisionMode"]["posture"])) {
    return value;
  }

  throw new InvalidDailyPostureError({
    originalValue: posture ?? null,
    source: source === "daily_readings.full_json.decisionMode" ? "daily_readings.full_json.decisionMode.posture" : "runtime.decisionMode.posture",
    readingId: context?.readingId,
  });
}

function buildLegacyPreviewDimension(preview: DailyPreviewJson): DailyPreviewJson["previewDimension"] {
  return {
    key: "career",
    title: "事业",
    status: "偏稳",
    signal: 60,
    summary: preview.shortAdvice,
    suggestion: preview.shortAdvice,
    risk: preview.riskHint,
    suitableActions: ["确认优先级", "推进一个明确动作"],
  };
}

function buildLegacyGlossaryTerms(full: DailyFullJson, previewTiming?: DailyPreviewJson["timing"]): NonNullable<DailyFullJson["glossaryTerms"]> {
  const timing = full.timing ?? previewTiming;
  return [
    { term: "流日", value: timing?.dayPillar ?? "待定", shortExplanation: "所选日期的干支节律，用来判断当日主气和行动姿态。", source: "timing" },
    { term: "十神", value: timing?.dayTenGod ?? "待定", shortExplanation: "流日和日主之间的关系，用来判断当日更偏资源、表达、责任或压力。", source: "bazi" },
  ];
}

function buildLegacySignal(full: DailyFullJson): NonNullable<DailyFullJson["signal"]> {
  const score = full.overall?.score ?? null;
  return {
    strength: score,
    label:
      typeof score !== "number"
        ? "中"
        : score >= 81
          ? "高"
          : score >= 74
            ? "中偏强"
            : score >= 64
              ? "中偏稳"
              : score >= 50
                ? "中"
                : "低",
    confidence: 60,
    confidenceReasons: ["旧记录未保存完整稳定性依据，建议重新生成。"],
  };
}

function buildLegacyAction(full: DailyFullJson): NonNullable<DailyFullJson["action"]> {
  return {
    firstAction: full.career?.bestAction ?? full.do?.[0] ?? "先确认今天最重要的一件事。",
    avoidAction: full.career?.avoidAction ?? full.avoid?.[0] ?? "避免用情绪替代事实。",
    decisionTempo: full.decisionMode?.posture === "advance" ? "稳推" : full.decisionMode?.posture === "adjust" ? "调整" : full.decisionMode?.posture === "consolidate" ? "适度收敛" : "观察",
    communicationStyle: "先说清事实、边界和下一步，再表达判断。",
  };
}

function buildLegacyDimensions(full: DailyFullJson): NonNullable<DailyFullJson["dimensions"]> {
  return [
    legacyDimension("career", "事业", full.career),
    legacyDimension("relationship", "关系", full.love),
    legacyDimension("wealth", "财务与资源", full.wealth),
    legacyDimension("self", "自我", full.self),
  ];
}

function normalizeDimensions(items: NonNullable<DailyFullJson["dimensions"]>) {
  return items.map((item) => ({
    ...item,
    title: item.key === "wealth" ? "财务与资源" : item.key === "self" ? "自我" : item.title,
    suitableActions: item.suitableActions.filter((action) => !/反馈|复盘/.test(action)),
  }));
}

function legacyDimension(
  key: NonNullable<DailyFullJson["dimensions"]>[number]["key"],
  title: string,
  section?: { score: number; reading: string; bestAction: string; avoidAction: string },
): NonNullable<DailyFullJson["dimensions"]>[number] {
  const score = section?.score ?? 60;
  return {
    key,
    title,
    status: score >= 74 ? "偏强" : score >= 60 ? "偏稳" : "偏压",
    signal: score,
    summary: section?.reading ?? "旧记录未保存该维度摘要。",
    suggestion: section?.bestAction ?? "先确认一个可执行动作。",
    risk: section?.avoidAction ?? "避免在信息不足时做复杂承诺。",
    suitableActions: ["确认边界", "推进小步动作"],
  };
}

function buildLegacyStructuredBasis(full: DailyFullJson, previewTiming?: DailyPreviewJson["timing"]): NonNullable<DailyFullJson["structuredBasis"]> {
  const timing = full.timing ?? previewTiming;
  return {
    dayMaster: "旧记录未保存",
    natalElementProfile: {},
    luckCycle: timing?.currentLuckCycle?.pillar,
    annualPillar: timing?.yearPillar ?? "待定",
    monthlyPillar: timing?.monthPillar ?? "待定",
    dailyPillar: timing?.dayPillar ?? "待定",
    dailyTenGod: timing?.dayTenGod ?? "待定",
    elementAdjustment: full.do?.slice(0, 2) ?? [],
    ziweiReferences: [],
    explanation: full.overall?.energyPattern ?? "旧记录未保存结构化依据，建议重新生成。",
  };
}

function buildLegacyHistoryAccess(full: DailyFullJson): NonNullable<DailyFullJson["historyAccess"]> {
  return {
    canSelectDate: true,
    selectedDate: full.date,
    minSelectableDate: full.date,
    maxSelectableDate: full.date,
    pastLookbackDays: 30,
    futureLookaheadDays: 0,
    dateMode: "today",
  };
}

function buildLegacyShareCard(full: DailyFullJson): NonNullable<DailyFullJson["shareCard"]> {
  return {
    title: `FateZen AI Today：${full.theme}`,
    subtitle: full.overall?.summary ?? "查看你的个人 Today 判断。",
    template: "jade_mist_v1",
    privacyLevel: "safe_public",
    includedSections: ["date", "theme", "summary", "firstAction", "risk", "basis", "brand", "disclaimer"],
  };
}

function normalizeTiming(timing: DailyPreviewJson["timing"]): NonNullable<DailyPreviewJson["timing"]> {
  const solarDate = timing?.solarDate ?? "";
  const snapshotLocalDateTime =
    timing?.snapshotLocalDateTime ?? `${solarDate || "1970-01-01"} 12:00:00`;
  const segmentStartLocalDateTime =
    timing?.segmentStartLocalDateTime ?? `${solarDate || "1970-01-01"} 00:00:00`;
  const segmentEndLocalDateTimeExclusive =
    timing?.segmentEndLocalDateTimeExclusive ?? `${solarDate || "1970-01-01"} 23:59:59`;
  return {
    solarDate,
    lunarDate: timing?.lunarDate ?? "",
    timeZone: timing?.timeZone ?? "UTC",
    snapshotLocalDateTime,
    segmentStartLocalDateTime,
    segmentEndLocalDateTimeExclusive,
    segmentKey:
      timing?.segmentKey ??
      [
        timing?.yearPillar ?? "待定",
        timing?.monthPillar ?? "待定",
        timing?.dayPillar ?? "待定",
        timing?.currentLuckCycle?.pillar ?? "none",
        segmentStartLocalDateTime,
        segmentEndLocalDateTimeExclusive,
      ].join("|"),
    hasIntradayTransition: timing?.hasIntradayTransition ?? false,
    yearPillar: timing?.yearPillar ?? "待定",
    monthPillar: timing?.monthPillar ?? "待定",
    dayPillar: timing?.dayPillar ?? "待定",
    yearTenGod: timing?.yearTenGod ?? "待定",
    monthTenGod: timing?.monthTenGod ?? "待定",
    dayTenGod: timing?.dayTenGod ?? "待定",
    yearRelationToDayMaster: timing?.yearRelationToDayMaster ?? "待定",
    monthRelationToDayMaster: timing?.monthRelationToDayMaster ?? "待定",
    dayRelationToDayMaster: timing?.dayRelationToDayMaster ?? "待定",
    annualTheme: timing?.annualTheme ?? "旧记录未保存年度主题。",
    currentLuckCycle: timing?.currentLuckCycle ?? null,
    timingSummary: timing?.timingSummary ?? "旧记录未保存完整节律摘要。",
  };
}

import { Solar } from "lunar-javascript";
import { resolveIntradayTimingSegment } from "@/lib/fortune/intraday-timing";
import {
  getLuckCycleTransitionsInTimeZone,
  selectLuckCycleAtZonedLocalDateTime,
} from "@/lib/fortune/luck-cycle";
import { calculateTenGod } from "@/lib/fortune/bazi";
import { assertNatalChartEligibleForDaily } from "@/lib/fortune/birth-input-reliability";
import { CONTROLS, ELEMENT_LABELS, GENERATES, STEM_ELEMENTS } from "@/lib/fortune/constants";
import type { NatalChart } from "@/lib/fortune/types";
import type { AccountDailyReading, DailyFullJson, DailyPosture, DailyPreviewJson, DailyTimingJson } from "@/lib/readings/types";

export const DAILY_READING_ENGINE_VERSION = "fatezen-daily-v0.3.2";
export const DAILY_READING_SOURCE = "local_natal_chart_daily_rules_v0.3.2";

export function generateAccountDailyReading(input: {
  chart: NatalChart;
  date?: Date;
  localDateTime?: string;
  instantUtc?: string;
  timeZone?: string;
  hasFullAccess: boolean;
}): AccountDailyReading {
  assertNatalChartEligibleForDaily(input.chart);
  const calculationDate = input.date ?? new Date();
  const localDateTime = resolveCalculationLocalDateTime(
    input.localDateTime,
    calculationDate,
  );
  const dateKey = localDateTime.slice(0, 10);
  const dayElement = input.chart.bazi.dayMaster.element;
  const favorable = input.chart.fiveElements.favorable[0] ?? dayElement;
  const unfavorable = input.chart.fiveElements.unfavorable[0] ?? input.chart.fiveElements.dominant[0] ?? dayElement;
  const timing = buildDailyTiming(
    localDateTime,
    input.timeZone ?? "UTC",
    input.chart,
    input.instantUtc ?? (input.localDateTime ? undefined : calculationDate.toISOString()),
  );
  const context = buildDailyContext(input.chart, timing);
  const keyword = keywordForContext(favorable, timing.dayTenGod);
  const theme = buildTheme(favorable, unfavorable, timing, context);

  const preview: DailyPreviewJson = {
    date: dateKey,
    keyword,
    oneLine: `当日重点是${theme}。`,
    shortAdvice: `流日${timing.dayPillar}落在${timing.dayTenGod}，优先处理能补足${ELEMENT_LABELS[favorable]}状态的任务。${timing.timingSummary}`,
    riskHint: `${ELEMENT_LABELS[unfavorable]}相关状态过强时，容易急躁、内耗或判断过度。当日策略是${postureText(context.posture)}，做决定前先看事实是否足够。`,
    unlockPrompt: "V1 完全免费，可查看事业、关系、财务与资源、自我四个维度。",
    previewDimension: buildPreviewDimension(input.chart, timing, context),
    timing,
  };

  const full = input.hasFullAccess
    ? buildFullReading(input.chart, dateKey, theme, keyword, favorable, unfavorable, timing, context)
    : null;

  return {
    readingDate: dateKey,
    accessLevel: input.hasFullAccess ? "full" : "preview",
    preview,
    full,
    generationSource: DAILY_READING_SOURCE,
    engineVersion: DAILY_READING_ENGINE_VERSION,
  };
}

export function accountDailyToLegacyUserFacing(reading: AccountDailyReading) {
  const full = reading.full;
  return {
    title: "Today 行动时机判断",
    dateLabel: new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(`${reading.readingDate}T00:00:00`)),
    theme: full?.theme ?? reading.preview.keyword,
    summary: full?.overall.summary ?? reading.preview.oneLine,
    basis: full?.basis ?? [{ label: "命盘依据", content: reading.preview.shortAdvice }],
    sections: {
      career: full ? { title: "事业", content: full.career.reading } : undefined,
      love: full ? { title: "关系", content: full.love.reading } : undefined,
      wealth: full ? { title: "财务与资源", content: full.wealth.reading } : undefined,
      self: full ? { title: "自我", content: full.self.reading } : undefined,
    },
    do: full?.do ?? [reading.preview.shortAdvice],
    avoid: full?.avoid ?? [reading.preview.riskHint],
    focusWord: reading.preview.keyword,
    luckyColor: full?.luckyColor ?? "青绿色",
    shareLine: reading.preview.oneLine,
  };
}

function buildFullReading(
  chart: NatalChart,
  date: string,
  theme: string,
  keyword: string,
  favorable: keyof typeof ELEMENT_LABELS,
  unfavorable: keyof typeof ELEMENT_LABELS,
  timing: DailyTimingJson,
  context: DailyContext,
): DailyFullJson {
  const baseScore = clampScore(
    (chart.pattern.confidence === "high" ? 70 : 64) +
      (timing.influenceScores?.total ?? relationScore(timing.dayRelationToDayMaster)) +
      postureScore(context.posture),
  );
  const careerScore = clampScore(baseScore + careerAdjustment(context));
  const loveScore = clampScore(baseScore + loveAdjustment(context));
  const wealthScore = clampScore(baseScore + wealthAdjustment(context));
  const selfScore = clampScore(baseScore + selfAdjustment(context));
  const careerReading = buildCareerReading(chart, timing, context);
  const loveReading = buildLoveReading(chart, timing, context);
  const wealthReading = buildWealthReading(chart, timing, context);
  const selfReading = buildSelfReading(chart, timing, context);
  const careerAction = careerBestAction(timing, context);
  const loveAction = "把一句模糊情绪改成一个具体请求，并观察对方是否稳定回应。";
  const wealthAction = context.structure.wealth >= 2 ? "推进一个低风险、可验证的收入线索。" : "整理现金流、预算和风险边界。";
  const selfAction = "用固定时间块完成最重要的一件事，并保留必要休息。";
  const doList = buildDoList(timing, context);
  const avoidList = buildAvoidList(unfavorable, context);
  const careerAvoidAction = "在权责、交付和时间窗口不清楚时承诺复杂合作。";
  const loveAvoidAction = "用沉默、反问或冷处理制造安全感。";
  const wealthAvoidAction = "把短期刺激误认为长期机会。";
  const selfAvoidAction = "反复比较他人进度。";

  return {
    date,
    theme,
    keyword,
    signal: buildDailySignal(chart, baseScore),
    action: buildDailyAction(careerAction, careerAvoidAction, context),
    dimensions: buildDailyDimensions({
      career: { score: careerScore, reading: careerReading, action: careerAction, risk: careerAvoidAction },
      love: { score: loveScore, reading: loveReading, action: loveAction, risk: loveAvoidAction },
      wealth: { score: wealthScore, reading: wealthReading, action: wealthAction, risk: wealthAvoidAction },
      self: { score: selfScore, reading: selfReading, action: selfAction, risk: selfAvoidAction },
    }, context),
    yiJi: {
      suitable: doList,
      avoid: avoidList,
    },
    structuredBasis: buildStructuredBasis(chart, timing, favorable, unfavorable, context),
    overall: {
      score: baseScore,
      summary: `当日适合用${ELEMENT_LABELS[favorable]}的方式补足状态，围绕${timing.dayTenGod}处理一个关键动作。整体姿态是${postureText(context.posture)}。`,
      energyPattern: `日主为${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}，当前大运${timing.currentLuckCycle?.pillar ?? "待校准"}，流年${timing.yearPillar}为${timing.yearTenGod}，流月${timing.monthPillar}为${timing.monthTenGod}，流日${timing.dayPillar}为${timing.dayTenGod}。`,
    },
    career: {
      score: careerScore,
      reading: careerReading,
      bestAction: careerAction,
      avoidAction: careerAvoidAction,
    },
    love: {
      score: loveScore,
      reading: loveReading,
      bestAction: loveAction,
      avoidAction: loveAvoidAction,
    },
    wealth: {
      score: wealthScore,
      reading: wealthReading,
      bestAction: wealthAction,
      avoidAction: wealthAvoidAction,
    },
    self: {
      score: selfScore,
      reading: selfReading,
      bestAction: selfAction,
      avoidAction: selfAvoidAction,
    },
    do: doList,
    avoid: avoidList,
    luckyColor: luckyColorForElement(favorable),
    riskReminder: `当${ELEMENT_LABELS[unfavorable]}状态过强时，先暂停十分钟再做回应。该日尤其要留意${context.primaryRisk}。`,
    decisionMode: {
      posture: context.posture,
      reason: context.postureReason,
    },
    calibrationHints: [],
    basis: [
      { label: "本命依据", content: `日主为${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}，命宫在${chart.ziwei.mingGong}。` },
      { label: "十神结构", content: `本命十神重点为${chart.tenGods.dominantGods.join("、") || "结构分散"}；当日流日天干对应${timing.dayTenGod}。` },
      { label: "当日节律", content: `流年${timing.yearPillar}：${timing.yearRelationToDayMaster}/${timing.yearTenGod}；流月${timing.monthPillar}：${timing.monthRelationToDayMaster}/${timing.monthTenGod}；流日${timing.dayPillar}：${timing.dayRelationToDayMaster}/${timing.dayTenGod}。` },
      { label: "大运与年度", content: `${timing.currentLuckCycle ? `当前大运${timing.currentLuckCycle.pillar}，十神为${timing.currentLuckCycle.tenGod}。` : "当前大运需结合起运年龄继续校准。"}${timing.annualTheme}` },
      { label: "紫微结构", content: `命宫在${chart.ziwei.mingGong}，命宫三方为${context.mingTriad.join("、") || "待定"}，适合把当日事件放回长期人生课题观察。` },
      { label: "五行策略", content: `当日行动以补${ELEMENT_LABELS[favorable]}、避${ELEMENT_LABELS[unfavorable]}过旺为主。` },
      { label: "结构提醒", content: chart.pattern.notes[0] ?? "出生时间完整度会影响部分时辰判断权重。" },
    ],
    glossaryTerms: buildGlossaryTerms(chart, timing, favorable, unfavorable),
    timing,
  };
}

function buildDailyTiming(
  localDateTime: string,
  timeZone: string,
  chart: NatalChart,
  instantUtc?: string,
): DailyTimingJson {
  const [datePart = "", timePart = ""] = localDateTime.split(" ");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute, second] = timePart.split(":").map(Number);
  const solar = Solar.fromYmdHms(year, month, day, hour, minute, second);
  const lunar = solar.getLunar();
  const yearPillar = lunar.getYearInGanZhiExact?.() ?? lunar.getYearInGanZhi();
  const monthPillar = lunar.getMonthInGanZhiExact?.() ?? lunar.getMonthInGanZhi();
  const dayPillar = lunar.getDayInGanZhiExact2?.() ?? lunar.getDayInGanZhi();
  const yearElement = elementFromPillar(yearPillar);
  const monthElement = elementFromPillar(monthPillar);
  const dayElement = elementFromPillar(dayPillar);
  const dayMasterElement = chart.bazi.dayMaster.element;
  const dayMasterStem = chart.bazi.dayMaster.stem;
  const yearRelation = getElementRelation(yearElement, dayMasterElement);
  const monthRelation = getElementRelation(monthElement, dayMasterElement);
  const dayRelation = getElementRelation(dayElement, dayMasterElement);
  const annualFlow = chart.timingBase.annualFlows.find((flow) => flow.year === year);
  const selectedLuckCycle = chart.timingBase.luckCycleStart
    ? selectLuckCycleAtZonedLocalDateTime(
        chart.timingBase.luckCycles,
        chart.timingBase.luckCycleStart.localDateTime,
        chart.bazi.calendar.timezone,
        localDateTime,
        timeZone,
        instantUtc,
      )
    : chart.timingBase.luckCycles.find(
        (cycle) =>
          cycle.startYear !== null &&
          cycle.endYear !== null &&
          year >= cycle.startYear &&
          year <= cycle.endYear,
      ) ?? null;
  const currentLuckCycle = selectedLuckCycle
    ? {
        pillar: `${selectedLuckCycle.stem}${selectedLuckCycle.branch}`,
        ageRange: `${selectedLuckCycle.startAge}-${selectedLuckCycle.endAge}岁`,
        tenGod: selectedLuckCycle.tenGod,
        elementRelation: selectedLuckCycle.elementRelation,
      }
    : null;
  const luckCycleTransitions = chart.timingBase.luckCycleStart
    ? getLuckCycleTransitionsInTimeZone(
        chart.timingBase.luckCycles,
        chart.timingBase.luckCycleStart.localDateTime,
        chart.bazi.calendar.timezone,
        datePart,
        timeZone,
      )
    : [];
  const segment = resolveIntradayTimingSegment({
    localDateTime,
    luckCycleTransitions,
  });
  const segmentKey = [
    yearPillar,
    monthPillar,
    dayPillar,
    currentLuckCycle?.pillar ?? "none",
    segment.startLocalDateTime,
    segment.endLocalDateTimeExclusive,
  ].join("|");
  const influenceScores = buildInfluenceScores({
    yearRelation,
    monthRelation,
    dayRelation,
    luckRelation: currentLuckCycle?.elementRelation ?? null,
  });

  return {
    solarDate: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    lunarDate: lunar.toString(),
    timeZone,
    snapshotLocalDateTime: localDateTime,
    segmentStartLocalDateTime: segment.startLocalDateTime,
    segmentEndLocalDateTimeExclusive: segment.endLocalDateTimeExclusive,
    segmentKey,
    hasIntradayTransition: segment.hasIntradayTransition,
    yearPillar,
    monthPillar,
    dayPillar,
    yearTenGod: calculateTenGod(dayMasterStem, stemFromPillar(yearPillar)),
    monthTenGod: calculateTenGod(dayMasterStem, stemFromPillar(monthPillar)),
    dayTenGod: calculateTenGod(dayMasterStem, stemFromPillar(dayPillar)),
    yearRelationToDayMaster: yearRelation,
    monthRelationToDayMaster: monthRelation,
    dayRelationToDayMaster: dayRelation,
    annualTheme:
      annualFlow?.pillar === yearPillar
        ? annualFlow.theme
        : annualThemeForRelation(yearRelation),
    currentLuckCycle,
    influenceScores,
    timingSummary: `${timingSnapshotLabel(localDateTime, timeZone, segment)}流日${dayPillar}为${calculateTenGod(dayMasterStem, stemFromPillar(dayPillar))}，对你的日主形成“${dayRelation}”关系；流月作为本月环境、流年和大运作为背景共同校准。`,
  };
}

export function hasSameDailyTimingSegment(
  left: DailyTimingJson | undefined,
  right: DailyTimingJson | undefined,
) {
  return Boolean(
    left?.segmentKey &&
      right?.segmentKey &&
      left.segmentKey === right.segmentKey,
  );
}

function resolveCalculationLocalDateTime(
  localDateTime: string | undefined,
  date: Date,
) {
  const value =
    localDateTime ?? date.toISOString().slice(0, 19).replace("T", " ");
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
    throw new Error(`Today 无法解析当地计算时刻：${value}`);
  }
  return value;
}

function timingSnapshotLabel(
  localDateTime: string,
  timeZone: string,
  segment: ReturnType<typeof resolveIntradayTimingSegment>,
) {
  const time = localDateTime.slice(11, 16);
  if (!segment.hasIntradayTransition) {
    return `以 ${timeZone} 当地时间 ${time} 的节律为准。`;
  }
  return `该日存在节气或大运切换；当前判断以 ${timeZone} ${segment.startLocalDateTime.slice(11, 16)}–${segment.endLocalDateTimeExclusive.slice(11, 16)} 的节律段为准。`;
}

function buildPreviewDimension(chart: NatalChart, timing: DailyTimingJson, context: DailyContext): DailyPreviewJson["previewDimension"] {
  const baseScore = clampScore(
    (chart.pattern.confidence === "high" ? 70 : 64) +
      (timing.influenceScores?.total ?? relationScore(timing.dayRelationToDayMaster)) +
      postureScore(context.posture),
  );
  const signal = clampScore(baseScore + careerAdjustment(context));

  return {
    key: "career",
    title: "事业",
    status: statusForSignal(signal, context.posture),
    signal,
    summary: buildCareerReading(chart, timing, context),
    suggestion: careerBestAction(timing, context),
    risk: "在权责、交付和时间窗口不清楚时承诺复杂合作。",
    suitableActions: ["确认优先级", "收束任务边界", "推进一个可检查结果"],
  };
}

function statusForSignal(signal: number, posture: DailyContext["posture"]): DailyPreviewJson["previewDimension"]["status"] {
  if (posture === "observe") return "需收束";
  if (posture === "adjust") return signal >= 72 ? "偏稳" : "偏散";
  if (posture === "consolidate") return "需收束";
  if (signal >= 78) return "偏强";
  if (signal >= 66) return "偏稳";
  return "偏压";
}

function buildDailySignal(chart: NatalChart, strength: number): DailyFullJson["signal"] {
  const trueSolarApplied =
    chart.bazi.calendar.trueSolarMethod === "apparent_solar_time_v3" ||
    chart.bazi.calendar.trueSolarMethod === "longitude_offset_v2" ||
    chart.bazi.calendar.trueSolarMethod === "longitude_offset_v1";
  const confidence = clampScore(
    (chart.pattern.confidence === "high" ? 86 : chart.pattern.confidence === "medium" ? 72 : 58) +
      (trueSolarApplied ? 4 : -4),
  );
  const confidenceReasons = [
    `命盘置信度：${chart.pattern.confidence === "high" ? "高" : chart.pattern.confidence === "medium" ? "中" : "低"}`,
    trueSolarApplied ? "已使用出生地经度做真太阳时经度校正。" : "未使用真太阳时经度校正，时辰相关判断已降权。",
    chart.pattern.notes[0] ?? "今日判断以八字流日、五行补泄和紫微长期领域权重共同校准。",
  ];

  return {
    strength,
    label: signalLabel(strength),
    confidence,
    confidenceReasons,
  };
}

function signalLabel(score: number): NonNullable<DailyFullJson["signal"]>["label"] {
  if (score >= 81) return "高";
  if (score >= 74) return "中偏强";
  if (score >= 64) return "中偏稳";
  if (score >= 50) return "中";
  return "低";
}

function buildDailyAction(
  firstAction: string,
  avoidAction: string,
  context: DailyContext,
): DailyFullJson["action"] {
  return {
    firstAction,
    avoidAction,
    decisionTempo: decisionTempoForPosture(context.posture),
    communicationStyle: communicationStyleForPosture(context.posture),
  };
}

function decisionTempoForPosture(posture: DailyContext["posture"]): NonNullable<DailyFullJson["action"]>["decisionTempo"] {
  if (posture === "advance") return "稳推";
  if (posture === "observe") return "观察";
  if (posture === "adjust") return "调整";
  return "适度收敛";
}

function communicationStyleForPosture(posture: DailyContext["posture"]) {
  if (posture === "advance") return "直接但留边界：说清目标、期限和交付标准。";
  if (posture === "observe") return "少承诺、多确认：先问清条件，再表达态度。";
  if (posture === "adjust") return "先调整表达和条件，再确认下一步。";
  return "减少承诺，优先保护边界和可逆性。";
}

function buildDailyDimensions(
  sections: {
    career: { score: number; reading: string; action: string; risk: string };
    love: { score: number; reading: string; action: string; risk: string };
    wealth: { score: number; reading: string; action: string; risk: string };
    self: { score: number; reading: string; action: string; risk: string };
  },
  context: DailyContext,
): NonNullable<DailyFullJson["dimensions"]> {
  return [
    buildDailyDimension("career", "事业", sections.career, context, ["确认优先级", "收束任务边界", "推进一个可检查结果"]),
    buildDailyDimension("wealth", "财务与资源", sections.wealth, context, ["整理现金流", "确认预算边界", "验证低风险线索"]),
    buildDailyDimension("relationship", "关系", sections.love, context, ["明确表达需求", "观察稳定回应", "减少试探沟通"]),
    buildDailyDimension("self", "自我", sections.self, context, ["固定时间块", "降低噪音", "保留休息"]),
  ];
}

function buildDailyDimension(
  key: NonNullable<DailyFullJson["dimensions"]>[number]["key"],
  title: string,
  section: { score: number; reading: string; action: string; risk: string },
  context: DailyContext,
  suitableActions: string[],
): NonNullable<DailyFullJson["dimensions"]>[number] {
  return {
    key,
    title,
    status: statusForSignal(section.score, context.posture),
    signal: section.score,
    summary: section.reading,
    suggestion: section.action,
    risk: section.risk,
    suitableActions,
  };
}

function buildStructuredBasis(
  chart: NatalChart,
  timing: DailyTimingJson,
  favorable: keyof typeof ELEMENT_LABELS,
  unfavorable: keyof typeof ELEMENT_LABELS,
  context: DailyContext,
): DailyFullJson["structuredBasis"] {
  return {
    dayMaster: `${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}`,
    natalElementProfile: chart.fiveElements.scores,
    luckCycle: timing.currentLuckCycle?.pillar,
    annualPillar: timing.yearPillar,
    monthlyPillar: timing.monthPillar,
    dailyPillar: timing.dayPillar,
    dailyTenGod: timing.dayTenGod,
    elementAdjustment: [`补${ELEMENT_LABELS[favorable]}`, `避${ELEMENT_LABELS[unfavorable]}过旺`],
    ziweiReferences: [`命宫：${chart.ziwei.mingGong}`, `命宫三方：${context.mingTriad.join("、") || "待定"}`],
    factorScores: timing.influenceScores,
    explanation: `流日${timing.dayPillar}为${timing.dayTenGod}，对日主形成“${timing.dayRelationToDayMaster}”关系；今日策略是${postureText(context.posture)}。`,
  };
}

type DailyContext = {
  posture: DailyPosture;
  postureReason: string;
  primaryRisk: string;
  structure: NatalChart["tenGods"]["structureSummary"];
  dominantGod: string;
  mingTriad: string[];
};

function buildDailyContext(
  chart: NatalChart,
  timing: DailyTimingJson,
): DailyContext {
  const structure = chart.tenGods.structureSummary;
  const posture = choosePosture(timing, structure);

  return {
    posture,
    postureReason: postureReason(posture, timing),
    primaryRisk: primaryRiskForTenGod(timing.dayTenGod),
    structure,
    dominantGod: chart.tenGods.dominantGods[0] ?? "结构分散",
    mingTriad: chart.ziwei.palaceGroups.mingTriad,
  };
}

function choosePosture(
  timing: DailyTimingJson,
  structure: NatalChart["tenGods"]["structureSummary"],
): DailyContext["posture"] {
  return explainDailyPostureDecision(timing, structure).posture;
}

export type DailyPostureTrigger =
  | "consolidate-external-pressure"
  | "advance-supported-structure"
  | "consolidate-low-total"
  | "adjust-finance-ten-god"
  | "adjust-total-magnitude"
  | "observe-default";

export function explainDailyPostureDecision(
  timing: Pick<
    DailyTimingJson,
    "influenceScores" | "dayRelationToDayMaster" | "dayTenGod"
  >,
  structure: NatalChart["tenGods"]["structureSummary"],
): { posture: DailyPosture; trigger: DailyPostureTrigger } {
  const total = timing.influenceScores?.total ?? relationScore(timing.dayRelationToDayMaster);
  if (timing.dayRelationToDayMaster === "外压" && total <= -3) {
    return {
      posture: "consolidate",
      trigger: "consolidate-external-pressure",
    };
  }
  if (
    total >= 4 &&
    (structure.output >= 1.5 || structure.authority >= 1.5)
  ) {
    return {
      posture: "advance",
      trigger: "advance-supported-structure",
    };
  }
  if (total <= -4) {
    return { posture: "consolidate", trigger: "consolidate-low-total" };
  }
  if (timing.dayTenGod.includes("财")) {
    return { posture: "adjust", trigger: "adjust-finance-ten-god" };
  }
  if (Math.abs(total) >= 2) {
    return { posture: "adjust", trigger: "adjust-total-magnitude" };
  }
  return { posture: "observe", trigger: "observe-default" };
}

function buildTheme(
  favorable: keyof typeof ELEMENT_LABELS,
  unfavorable: keyof typeof ELEMENT_LABELS,
  timing: DailyTimingJson,
  context: DailyContext,
) {
  return `${timing.dayTenGod}主事，以${ELEMENT_LABELS[favorable]}补势，避${ELEMENT_LABELS[unfavorable]}过旺，整体${postureText(context.posture)}`;
}

function elementFromPillar(pillar: string) {
  const stem = pillar.slice(0, 1);
  return STEM_ELEMENTS[stem as keyof typeof STEM_ELEMENTS] ?? "earth";
}

function stemFromPillar(pillar: string) {
  return pillar.slice(0, 1);
}

function getElementRelation(source: keyof typeof ELEMENT_LABELS, target: keyof typeof ELEMENT_LABELS) {
  if (source === target) return "同气";
  if (GENERATES[source] === target) return "生扶";
  if (GENERATES[target] === source) return "泄秀";
  if (CONTROLS[source] === target) return "外压";
  if (CONTROLS[target] === source) return "财星/资源牵动";
  return "平衡";
}

function keywordForContext(element: keyof typeof ELEMENT_LABELS, tenGod: string) {
  if (tenGod === "正官" || tenGod === "七杀") return "守界";
  if (tenGod === "正财" || tenGod === "偏财") return "定财";
  if (tenGod === "食神" || tenGod === "伤官") return "输出";
  if (tenGod === "正印" || tenGod === "偏印") return "蓄能";
  return keywordForElement(element);
}

function postureText(posture: DailyContext["posture"]) {
  const labels = {
    advance: "稳步推进",
    observe: "保持观察",
    adjust: "调整方案",
    consolidate: "适度收敛",
  };
  return labels[posture];
}

function postureReason(posture: DailyContext["posture"], timing: DailyTimingJson) {
  if (posture === "advance") {
    return `流日与日主形成${timing.dayRelationToDayMaster}，且${timing.dayTenGod}适合把判断落到行动。`;
  }
  if (posture === "consolidate") {
    return `流日形成${timing.dayRelationToDayMaster}，外部规则、压力或约束感更强，先守边界更稳。`;
  }
  if (posture === "adjust") return `流日${timing.dayTenGod}更适合修改条件、表达或节奏，再确认下一步。`;
  return `流日${timing.dayTenGod}更适合收集事实、观察变化，暂不做不可逆承诺。`;
}

function primaryRiskForTenGod(tenGod: string) {
  const risks: Record<string, string> = {
    比肩: "自我坚持过强，忽略他人真实信息",
    劫财: "竞争感上头，冲动争资源",
    食神: "只想舒服输出，忽略交付边界",
    伤官: "表达过锋利，挑战规则过度",
    偏财: "被短期机会牵动，低估风险",
    正财: "过度纠结确定性，错过必要沟通",
    七杀: "压力下急于证明自己",
    正官: "过度服从规则，行动变慢",
    偏印: "想太多、证据太少，陷入孤立判断",
    正印: "依赖支持，迟迟不做决定",
  };
  return risks[tenGod] ?? "用情绪替代证据";
}

function relationScore(relation: string) {
  const scores: Record<string, number> = {
    生扶: 4,
    生扶日主: 4,
    同气: 2,
    泄秀: 1,
    日主泄秀: 1,
    平衡: 0,
    关系平稳: 0,
    "财星/资源牵动": -1,
    日主所克: -1,
    外压: -4,
    克制日主: -4,
  };
  return scores[relation] ?? 0;
}

function buildInfluenceScores(input: {
  luckRelation: string | null;
  yearRelation: string;
  monthRelation: string;
  dayRelation: string;
}): NonNullable<DailyTimingJson["influenceScores"]> {
  const luckCycle = input.luckRelation ? relationScore(input.luckRelation) * 0.25 : 0;
  const year = relationScore(input.yearRelation) * 0.35;
  const month = relationScore(input.monthRelation) * 0.65;
  const day = relationScore(input.dayRelation);
  return {
    luckCycle: roundFactor(luckCycle),
    year: roundFactor(year),
    month: roundFactor(month),
    day: roundFactor(day),
    total: roundFactor(luckCycle + year + month + day),
  };
}

function roundFactor(value: number) {
  return Math.round(value * 100) / 100;
}

function postureScore(posture: DailyContext["posture"]) {
  if (posture === "advance") return 2;
  if (posture === "consolidate") return -2;
  if (posture === "adjust") return 0;
  return 0;
}

function careerAdjustment(context: DailyContext) {
  return (context.structure.authority >= 2 ? 4 : 0) + (context.posture === "advance" ? 2 : 0);
}

function loveAdjustment(context: DailyContext) {
  return context.posture === "consolidate" ? -3 : context.structure.peer >= 2 ? 1 : 0;
}

function wealthAdjustment(context: DailyContext) {
  return context.structure.wealth >= 2 ? 4 : context.structure.output >= 2 ? 1 : -1;
}

function selfAdjustment(context: DailyContext) {
  return context.structure.resource >= 2 ? 4 : context.posture === "observe" ? 2 : 0;
}

function clampScore(score: number) {
  return Math.max(45, Math.min(92, Math.round(score)));
}

function buildCareerReading(chart: NatalChart, timing: DailyTimingJson, context: DailyContext) {
  if (context.structure.authority >= 2 || timing.dayTenGod === "正官" || timing.dayTenGod === "七杀") {
    return `事业上重点是规则、责任和边界。你的命宫三方为${context.mingTriad.join("、") || "待定"}，该日适合把目标拆成角色、交付和时间节点，少做模糊承诺。`;
  }
  if (context.structure.output >= 2 || timing.dayTenGod === "食神" || timing.dayTenGod === "伤官") {
    return `事业上适合输出观点、整理方案或交付阶段成果。${context.dominantGod}在本命结构里较突出，该日要把表达落到可验证结果。`;
  }
  return `事业上适合处理边界清楚、能形成积累的任务。当日流日${timing.dayTenGod}，不宜临时开启过多新战线。`;
}

function careerBestAction(timing: DailyTimingJson, context: DailyContext) {
  if (context.posture === "advance") return `推进一个${timing.dayTenGod}相关的关键交付。`;
  if (context.posture === "consolidate") return "先确认规则、责任和对方预期，减少不可逆承诺。";
  if (context.posture === "adjust") return "调整一个卡住的任务，写清事实、风险和下一步。";
  return "先收集关键信息，再决定是否推进。";
}

function buildLoveReading(chart: NatalChart, timing: DailyTimingJson, context: DailyContext) {
  const palace = chart.ziwei.palaces.find((item) => item.name.includes("夫妻"));
  const stars = palace?.mainStars.join("、") || "需结合对宫与三方观察";
  return `关系上重点看真实需求、边界和稳定回应。夫妻宫主星为${stars}；当日流日${timing.dayTenGod}，适合把感受翻译成具体请求，不适合用试探判断关系本质。${context.posture === "observe" ? "该日情绪压力偏强，先不要急着定性。" : ""}`;
}

function buildWealthReading(chart: NatalChart, timing: DailyTimingJson, context: DailyContext) {
  const palace = chart.ziwei.palaces.find((item) => item.name.includes("财帛"));
  const stars = palace?.mainStars.join("、") || "需借对宫观察";
  if (timing.dayTenGod.includes("财") || context.structure.wealth >= 2) {
  return `财务与资源议题被牵动。财帛宫主星为${stars}，该日适合处理现金流、报价、预算或低风险收入线索，但不适合把命理判断当成投资买卖信号。`;
  }
  return `财务与资源上适合检查现金流、预算和资源分配。财帛宫主星为${stars}，该日重点不是冒险，而是确认哪些机会真正能沉淀。`;
}

function buildSelfReading(chart: NatalChart, timing: DailyTimingJson, context: DailyContext) {
  const palace = chart.ziwei.palaces.find((item) => item.name.includes("福德"));
  const stars = palace?.mainStars.join("、") || "需结合整体命盘观察";
  return `自我状态适合通过秩序恢复稳定。福德宫主星为${stars}；当日${timing.dayTenGod}主事，整体姿态是${postureText(context.posture)}，越是想一次解决所有问题，越需要先降噪、定优先级。`;
}

function buildDoList(timing: DailyTimingJson, context: DailyContext) {
  if (context.posture === "advance") {
    return [`推进一个${timing.dayTenGod}相关的关键动作`, "把机会转成明确交付", "控制同时推进的事项数量"];
  }
  if (context.posture === "consolidate") {
    return ["先确认边界和风险", "减少临时承诺", "把压力拆成可处理事项"];
  }
  if (context.posture === "adjust") return ["修改一个卡住的方案", "把重要决定拆成事实、风险、下一步", "确认调整后的条件"];
  return ["收集关键信息", "观察条件变化", "保留后续判断空间"];
}

function buildAvoidList(unfavorable: keyof typeof ELEMENT_LABELS, context: DailyContext) {
  return [
    `${ELEMENT_LABELS[unfavorable]}状态过强时马上做决定`,
    context.posture === "advance" ? "推进太多目标导致失焦" : "在信息不足时做不可逆承诺",
    "用情绪替代证据",
  ];
}

function buildGlossaryTerms(
  chart: NatalChart,
  timing: DailyTimingJson,
  favorable: keyof typeof ELEMENT_LABELS,
  unfavorable: keyof typeof ELEMENT_LABELS,
): NonNullable<DailyFullJson["glossaryTerms"]> {
  const dayMaster = `${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}`;
  const trueSolarMethod = chart.bazi.calendar.trueSolarMethod ?? "none";
  const trueSolarValue =
    (trueSolarMethod === "apparent_solar_time_v3" ||
      trueSolarMethod === "longitude_offset_v2" ||
      trueSolarMethod === "longitude_offset_v1") &&
    chart.bazi.calendar.trueSolarTime
      ? `${chart.bazi.calendar.trueSolarTime}（视太阳时校正 ${chart.bazi.calendar.trueSolarOffsetMinutes ?? 0} 分钟）`
      : "未校正或不适用";

  return [
    {
      term: "流日",
      value: `${timing.dayPillar} / ${timing.dayTenGod}`,
      shortExplanation: "所选日期的干支节律，用来判断当日的主气、压力来源和行动姿态。",
      source: "timing",
    },
    {
      term: "十神",
      value: timing.dayTenGod,
      shortExplanation: "流日天干和你的日主之间的关系，用来判断当日更偏资源、表达、责任、机会还是同类竞争。",
      source: "bazi",
    },
    {
      term: "日主",
      value: dayMaster,
      shortExplanation: "命盘里代表你的基准点。每日判断不是单看当天，而是看当天节律如何作用到日主和原局结构。",
      source: "bazi",
    },
    {
      term: "五行补泄",
      value: `补${ELEMENT_LABELS[favorable]}，避${ELEMENT_LABELS[unfavorable]}过旺`,
      shortExplanation: "不是简单缺什么补什么，而是看当日能量会生扶、消耗、克制还是放大你的原局结构。",
      source: "five_elements",
    },
    {
      term: "命宫三方",
      value: chart.ziwei.palaceGroups.mingTriad.join("、") || "待校准",
      shortExplanation: "紫微里用于观察长期人生课题的结构，今日事件会被放回命宫、财帛、官禄等相关宫位里理解。",
      source: "ziwei",
    },
    {
      term: "真太阳时",
      value: trueSolarValue,
      shortExplanation: "结合出生地经度、出生时法定时区与均时差修正出生时间，并同步处理跨日。",
      source: "solar_time",
    },
  ];
}

function annualThemeForRelation(relation: string) {
  const themes: Record<string, string> = {
    同气: "年度自我意识和同类竞争被放大，适合稳住边界。",
    生扶: "年度外部支持和恢复力增强，适合学习、修复和承接资源。",
    泄秀: "年度输出表达和创造力增强，适合展示成果但要控制消耗。",
    外压: "年度压力、规则和责任感增强，适合守纪律但忌硬扛。",
    "财星/资源牵动": "年度资源调度和现实议题增强，适合处理钱财、项目和结果。",
  };
  return themes[relation] ?? "年度节律平稳，重点看大运与现实条件。";
}

function keywordForElement(element: keyof typeof ELEMENT_LABELS) {
  const words: Record<keyof typeof ELEMENT_LABELS, string> = {
    wood: "生发",
    fire: "表达",
    earth: "定盘",
    metal: "决断",
    water: "蓄势",
  };
  return words[element];
}

function luckyColorForElement(element: keyof typeof ELEMENT_LABELS) {
  const colors: Record<keyof typeof ELEMENT_LABELS, string> = {
    wood: "青绿色",
    fire: "朱红色",
    earth: "米黄色",
    metal: "白金色",
    water: "深蓝色",
  };
  return colors[element];
}

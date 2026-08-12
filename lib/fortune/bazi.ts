import { Solar } from "lunar-javascript";
import type { EightChar } from "lunar-javascript";
import {
  BRANCH_ELEMENTS,
  CONTROLS,
  ELEMENT_KEYS,
  GENERATES,
  HIDDEN_STEMS,
  STEM_ELEMENTS,
  STEM_POLARITY,
  TEN_GODS,
} from "@/lib/fortune/constants";
import type {
  BaziJson,
  ElementKey,
  FiveElementsJson,
  FortuneBirthInput,
  Pillar,
  TenGodsJson,
  TimingBaseJson,
} from "@/lib/fortune/types";
import {
  formatInstantInTimeZone,
  resolveLocalDateTime,
} from "@/lib/fortune/local-date-time";
import {
  calculateLuckCycleStart,
  LUCK_CYCLE_START_CONVENTION,
  selectLuckCycleAtZonedLocalDateTime,
} from "@/lib/fortune/luck-cycle";

type BirthParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

const ANNUAL_FLOW_WINDOW_YEARS = 30;

export function generateBaziBase(input: FortuneBirthInput, referenceDate = new Date()): {
  bazi: BaziJson;
  fiveElements: FiveElementsJson;
  tenGods: TenGodsJson;
  timingBase: TimingBaseJson;
} {
  const calibration = calculateTrueSolarCalibration({
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    birthTimeUnknown: input.birthTimeUnknown,
    birthUtcOffsetMinutes: input.birthUtcOffsetMinutes,
    longitude: input.longitude ?? null,
    timezone: input.timezone,
  });
  const parts = parseBirthParts(input, calibration.adjustedDate, calibration.trueSolarTime);
  const solar = Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, 0);
  const lunar = solar.getLunar();
  const eightChar = lunar.getEightChar();
  const dayMasterStem = eightChar.getDayGan();

  const year = buildPillar(eightChar.getYearGan(), eightChar.getYearZhi(), dayMasterStem);
  const month = buildPillar(eightChar.getMonthGan(), eightChar.getMonthZhi(), dayMasterStem);
  const day = buildPillar(eightChar.getDayGan(), eightChar.getDayZhi(), dayMasterStem);
  const hour = input.birthTimeUnknown
    ? null
    : buildPillar(eightChar.getTimeGan(), eightChar.getTimeZhi(), dayMasterStem);

  const scores = calculateElementScores({ year, month, day, hour });
  const fiveElements = buildFiveElements(scores, day.stemElement, input.birthTimeUnknown);
  const tenGods = buildTenGods({ year, month, day, hour }, dayMasterStem);
  const hiddenStems = buildHiddenStems({ year, month, day, hour }, dayMasterStem);

  const currentYear = referenceDate.getUTCFullYear();
  const annualFlows = buildAnnualFlows(currentYear, dayMasterStem, day.stemElement);
  const currentYearFlow = buildAnnualFlowForDate(referenceDate, dayMasterStem, day.stemElement);
  const luckCycleStart = input.gender && !input.birthTimeUnknown
    ? calculateLuckCycleStart(
        eightChar,
        input.gender === "female" ? 0 : 1,
      )
    : null;
  const luckCycles = input.birthTimeUnknown
    ? []
    : buildLuckCycles(eightChar, input.gender, dayMasterStem, day.stemElement);

  return {
    bazi: {
      calendar: {
        solarDate: input.birthDate,
        lunarDate: lunar.toString(),
        isLeapMonth: lunar.getMonth() < 0,
        timezone: input.timezone,
        birthPlaceFormatted: input.birthPlaceFormatted ?? input.birthPlace ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        originalBirthTime: input.birthTime,
        birthUtcOffsetMinutes: calibration.birthUtcOffsetMinutes,
        birthInstantUtc: calibration.birthInstantUtc,
        adjustedSolarDate: calibration.adjustedDate,
        trueSolarTime: calibration.trueSolarTime,
        trueSolarOffsetMinutes: calibration.offsetMinutes,
        trueSolarMethod: calibration.method,
        timeCalibrationNotes: calibration.notes,
      },
      pillars: { year, month, day, hour },
      dayMaster: {
        stem: dayMasterStem,
        element: day.stemElement,
        polarity: day.polarity,
        strengthLevel: dayMasterStrength(scores, day.stemElement),
      },
      hiddenStems,
      season: buildSeason(month.branch, day.stemElement),
    },
    fiveElements,
    tenGods,
    timingBase: {
      referenceDate: referenceDate.toISOString().slice(0, 10),
      yearBoundary: "lichun",
      luckCycleStart: luckCycleStart
        ? {
            method: luckCycleStart.method,
            localDateTime: luckCycleStart.localDateTime,
            offset: luckCycleStart.offset,
            ageConvention: LUCK_CYCLE_START_CONVENTION.ageConvention,
          }
        : undefined,
      luckCycles,
      currentLuckCycle: findCurrentLuckCycle(
        luckCycles,
        referenceDate,
        luckCycleStart?.localDateTime ?? null,
        input.timezone,
      ),
      currentYear: {
        year: currentYear,
        pillar: currentYearFlow.pillar,
        relationToDayMaster: currentYearFlow.elementRelation,
      },
      annualFlows,
    },
  };
}

export function calculateTrueSolarCalibration(input: {
  birthDate: string;
  birthTime: string | null;
  birthTimeUnknown: boolean;
  birthUtcOffsetMinutes?: number | null;
  longitude: number | null;
  timezone: string;
}): {
  adjustedDate: string | null;
  trueSolarTime: string | null;
  offsetMinutes: number | null;
  birthUtcOffsetMinutes: number | null;
  birthInstantUtc: string | null;
  method: "apparent_solar_time_v3" | "none";
  notes: string[];
} {
  if (input.birthTimeUnknown || !input.birthTime) {
    return {
      trueSolarTime: null,
      adjustedDate: input.birthDate,
      offsetMinutes: null,
      birthUtcOffsetMinutes: null,
      birthInstantUtc: null,
      method: "none",
      notes: ["出生时间未知或未选择经纬度，未做真太阳时校正。"],
    };
  }
  const birthTime = input.birthTime;
  const resolution = resolveLocalDateTime({
    date: input.birthDate,
    time: birthTime,
    timezone: input.timezone,
    selectedOffsetMinutes: input.birthUtcOffsetMinutes,
  });
  if (input.longitude === null) {
    return {
      trueSolarTime: null,
      adjustedDate: input.birthDate,
      offsetMinutes: null,
      birthUtcOffsetMinutes: resolution.effectiveOffsetMinutes,
      birthInstantUtc: resolution.instantUtc,
      method: "none",
      notes: ["未选择出生地经纬度，未做真太阳时校正。"],
    };
  }

  const offsetHours = resolution.effectiveOffsetMinutes / 60;
  const standardMeridian = offsetHours * 15;
  const longitudeOffsetMinutes = (input.longitude - standardMeridian) * 4;
  const equationOfTimeMinutes = calculateEquationOfTimeMinutes(
    input.birthDate,
    birthTime,
  );
  const offsetMinutes = Math.round(
    longitudeOffsetMinutes + equationOfTimeMinutes,
  );
  const adjusted = addMinutesToLocalDateTime(input.birthDate, birthTime, offsetMinutes);

  return {
    adjustedDate: adjusted.date,
    trueSolarTime: adjusted.time,
    offsetMinutes,
    birthUtcOffsetMinutes: resolution.effectiveOffsetMinutes,
    birthInstantUtc: resolution.instantUtc,
    method: "apparent_solar_time_v3",
    notes: [
      `按经度 ${input.longitude} 和出生时法定 UTC 偏移对应经线 ${standardMeridian} 计算经度差：${formatMinutes(longitudeOffsetMinutes)} 分钟。`,
      `按出生日期计算均时差：${formatMinutes(equationOfTimeMinutes)} 分钟。`,
      `视太阳时总校正：${offsetMinutes} 分钟。`,
      adjusted.dayOffset === 0 ? "校正后未跨越日期边界。" : `校正后跨越日期边界，日期同步调整为 ${adjusted.date}。`,
      "采用 NOAA 近似太阳位置公式；结果用于分钟级排盘校正，不代表天文观测级精密历表。",
    ],
  };
}

export function calculateEquationOfTimeMinutes(
  birthDate: string,
  birthTime: string,
): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  const [hour = 0, minute = 0] = birthTime.split(":").map(Number);
  const startOfYear = Date.UTC(year, 0, 1);
  const currentDate = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((currentDate - startOfYear) / 86_400_000) + 1;
  const daysInYear = isLeapYear(year) ? 366 : 365;
  const fractionalHour = hour + minute / 60;
  const gamma =
    (2 * Math.PI / daysInYear) *
    (dayOfYear - 1 + (fractionalHour - 12) / 24);

  return (
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma))
  );
}

function parseBirthParts(input: FortuneBirthInput, calibratedDate: string | null, calibratedTime: string | null): BirthParts {
  const [year, month, day] = (calibratedDate ?? input.birthDate).split("-").map(Number);
  const time = calibratedTime ?? input.birthTime;
  const hour = input.birthTimeUnknown || !time ? 12 : Number(time.split(":")[0]);
  const minute = input.birthTimeUnknown || !time ? 0 : Number(time.split(":")[1] ?? 0);
  return { year, month, day, hour, minute };
}

function addMinutesToLocalDateTime(date: string, clock: string, minutesToAdd: number) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour = 0, minute = 0] = clock.split(":").map(Number);
  const original = Date.UTC(year, month - 1, day, hour, minute, 0);
  const adjusted = new Date(original + minutesToAdd * 60 * 1000);
  const adjustedDate = adjusted.toISOString().slice(0, 10);
  const adjustedTime = `${String(adjusted.getUTCHours()).padStart(2, "0")}:${String(adjusted.getUTCMinutes()).padStart(2, "0")}`;
  const dayOffset = Math.round((Date.parse(`${adjustedDate}T00:00:00.000Z`) - Date.parse(`${date}T00:00:00.000Z`)) / 86_400_000);
  return { date: adjustedDate, time: adjustedTime, dayOffset };
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function formatMinutes(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function buildPillar(stem: string, branch: string, dayMasterStem: string): Pillar {
  const stemElement = STEM_ELEMENTS[stem as keyof typeof STEM_ELEMENTS] ?? "earth";
  const branchElement = BRANCH_ELEMENTS[branch as keyof typeof BRANCH_ELEMENTS] ?? "earth";

  return {
    stem,
    branch,
    stemElement,
    branchElement,
    polarity: STEM_POLARITY[stem as keyof typeof STEM_POLARITY] ?? "yang",
    tenGod: stem === dayMasterStem ? "日主" : calculateTenGod(dayMasterStem, stem),
  };
}

function calculateElementScores(pillars: BaziJson["pillars"]): Record<ElementKey, number> {
  const scores = emptyElementScores();

  for (const [pillarName, pillar] of Object.entries(pillars) as Array<[keyof BaziJson["pillars"], Pillar | null]>) {
    if (!pillar) continue;
    scores[pillar.stemElement] += 1;
    const hidden = HIDDEN_STEMS[pillar.branch as keyof typeof HIDDEN_STEMS] ?? [];
    const seasonalMultiplier = pillarName === "month" ? 1.5 : 1;
    hidden.forEach((stem, index) => {
      const element = STEM_ELEMENTS[stem as keyof typeof STEM_ELEMENTS];
      if (!element) return;
      scores[element] += hiddenStemElementWeight(index, hidden.length) * seasonalMultiplier;
    });
  }

  return Object.fromEntries(
    Object.entries(scores).map(([element, score]) => [element, Number(score.toFixed(3))]),
  ) as Record<ElementKey, number>;
}

function buildFiveElements(
  scores: Record<ElementKey, number>,
  dayMasterElement: ElementKey,
  birthTimeUnknown: boolean,
): FiveElementsJson {
  const total = Object.values(scores).reduce((sum, value) => sum + value, 0);
  const dominant = ELEMENT_KEYS.filter((element) => total > 0 && scores[element] / total >= 0.35);
  const weak = ELEMENT_KEYS.filter((element) => total > 0 && scores[element] / total <= 0.1);
  const strength = dayMasterStrength(scores, dayMasterElement);

  let favorable: ElementKey[];
  let unfavorable: ElementKey[];

  if (strength === "weak") {
    favorable = [dayMasterElement, findGeneratingElement(dayMasterElement)];
    unfavorable = [CONTROLS[dayMasterElement], GENERATES[dayMasterElement]];
  } else if (strength === "strong") {
    favorable = [CONTROLS[dayMasterElement], GENERATES[dayMasterElement], findControlledBy(dayMasterElement)];
    unfavorable = [dayMasterElement, findGeneratingElement(dayMasterElement)];
  } else {
    favorable = weak.length > 0 ? weak : ELEMENT_KEYS.filter((element) => !dominant.includes(element)).slice(0, 2);
    unfavorable = dominant;
  }

  const notes = [
    `日主五行权重判断为${strength === "weak" ? "偏弱" : strength === "strong" ? "偏强" : "相对平衡"}。`,
  ];
  if (birthTimeUnknown) {
    notes.push("出生时间未知，时柱、紫微身宫和部分晚年/行动模式判断权重降低。");
  }

  return {
    scores,
    scoreMethod: "visible_stems_hidden_stems_season_v2",
    dominant,
    weak,
    balanced: dominant.length === 0 && weak.length === 0,
    favorable: uniqueElements(favorable),
    unfavorable: uniqueElements(unfavorable),
    notes,
  };
}

function buildTenGods(
  pillars: BaziJson["pillars"],
  dayMasterStem: string,
): TenGodsJson {
  const byPillar = {
    year: calculateTenGod(dayMasterStem, pillars.year.stem),
    month: calculateTenGod(dayMasterStem, pillars.month.stem),
    day: "日主",
    hour: pillars.hour ? calculateTenGod(dayMasterStem, pillars.hour.stem) : null,
  };
  const distribution: Record<string, number> = Object.fromEntries(TEN_GODS.map((god) => [god, 0]));
  const byHiddenStem = buildHiddenStemTenGods(pillars, dayMasterStem);

  for (const god of Object.values(byPillar)) {
    if (god && god !== "日主") distribution[god] = (distribution[god] ?? 0) + 1;
  }

  for (const hidden of byHiddenStem) {
    distribution[hidden.tenGod] = (distribution[hidden.tenGod] ?? 0) + hiddenStemScore(hidden.weight);
  }

  const sorted = Object.entries(distribution).sort((a, b) => b[1] - a[1]);
  const dominantGods = sorted.filter(([, value]) => value > 0).slice(0, 3).map(([name]) => name);
  const missingGods = sorted.filter(([, value]) => value === 0).map(([name]) => name);

  return {
    byPillar,
    byHiddenStem,
    distribution,
    dominantGods,
    missingGods,
    interpretationKeys: dominantGods.map((god) => tenGodInterpretationKey(god)),
    structureSummary: buildTenGodStructureSummary(distribution),
  };
}

function buildLuckCycles(
  eightChar: EightChar,
  gender: string | null,
  dayMasterStem: string,
  dayMasterElement: ElementKey,
): TimingBaseJson["luckCycles"] {
  if (!gender) return [];
  const genderInt = gender === "female" ? 0 : 1;
  const yun = eightChar.getYun(
    genderInt,
    LUCK_CYCLE_START_CONVENTION.lunarJavascriptSect,
  );
  const start = calculateLuckCycleStart(eightChar, genderInt);
  const birthYear = eightChar.getLunar().getSolar().getYear();

  return yun
    .getDaYun()
    .slice(1, 9)
    .map((cycle, index) => {
      const ganZhi = cycle.getGanZhi();
      const startYear = start.year + index * 10;
      const startAge = startYear - birthYear + 1;
      return {
        startAge,
        endAge: startAge + 9,
        startYear,
        endYear: startYear + 9,
        stem: ganZhi.slice(0, 1),
        branch: ganZhi.slice(1, 2),
        tenGod: calculateTenGod(dayMasterStem, ganZhi.slice(0, 1)),
        elementRelation: getElementRelation(
          STEM_ELEMENTS[ganZhi.slice(0, 1) as keyof typeof STEM_ELEMENTS],
          dayMasterElement,
        ),
      };
    });
}

function buildHiddenStems(
  pillars: BaziJson["pillars"],
  dayMasterStem: string,
): BaziJson["hiddenStems"] {
  return buildHiddenStemTenGods(pillars, dayMasterStem).reduce<BaziJson["hiddenStems"]>(
    (result, hidden) => {
      let group = result.find((item) => item.pillar === hidden.pillar);
      if (!group) {
        group = { pillar: hidden.pillar, branch: hidden.branch, stems: [] };
        result.push(group);
      }

      group.stems.push({
        stem: hidden.stem,
        element: STEM_ELEMENTS[hidden.stem as keyof typeof STEM_ELEMENTS] ?? "earth",
        tenGod: hidden.tenGod,
        weight: hidden.weight,
      });

      return result;
    },
    [],
  );
}

function buildHiddenStemTenGods(
  pillars: BaziJson["pillars"],
  dayMasterStem: string,
): TenGodsJson["byHiddenStem"] {
  return (["year", "month", "day", "hour"] as const).flatMap((pillarName) => {
    const pillar = pillars[pillarName];
    if (!pillar) return [];

    const stems = HIDDEN_STEMS[pillar.branch as keyof typeof HIDDEN_STEMS] ?? [];
    return stems.map((stem, index) => ({
      pillar: pillarName,
      branch: pillar.branch,
      stem,
      tenGod: calculateTenGod(dayMasterStem, stem),
      weight: hiddenStemWeight(index),
    }));
  });
}

function buildSeason(monthBranch: string, dayMasterElement: ElementKey): BaziJson["season"] {
  const monthCommandElement = BRANCH_ELEMENTS[monthBranch as keyof typeof BRANCH_ELEMENTS] ?? "earth";
  const supportRelation = getSeasonSupport(monthCommandElement, dayMasterElement);

  return {
    monthBranch,
    monthCommandElement,
    seasonElement: monthCommandElement,
    dayMasterSupport: supportRelation,
  };
}

function buildAnnualFlows(
  currentYear: number,
  dayMasterStem: string,
  dayMasterElement: ElementKey,
): TimingBaseJson["annualFlows"] {
  return Array.from({ length: ANNUAL_FLOW_WINDOW_YEARS }, (_, index) => {
    const year = currentYear + index;
    const lunar = Solar.fromYmd(year, 7, 1).getLunar();
    const pillar = lunar.getYearInGanZhiExact?.() ?? lunar.getYearInGanZhi();
    const stem = pillar.slice(0, 1);
    const branch = pillar.slice(1, 2);
    const elementRelation = getElementRelation(
      STEM_ELEMENTS[stem as keyof typeof STEM_ELEMENTS],
      dayMasterElement,
    );

    return {
      year,
      pillar,
      stem,
      branch,
      tenGod: calculateTenGod(dayMasterStem, stem),
      elementRelation,
      theme: buildAnnualTheme(elementRelation),
    };
  });
}

function buildAnnualFlowForDate(
  date: Date,
  dayMasterStem: string,
  dayMasterElement: ElementKey,
) {
  const solar = Solar.fromYmd(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  const lunar = solar.getLunar();
  const pillar = lunar.getYearInGanZhiExact?.() ?? lunar.getYearInGanZhi();
  const stem = pillar.slice(0, 1);
  return {
    year: date.getUTCFullYear(),
    pillar,
    stem,
    branch: pillar.slice(1, 2),
    tenGod: calculateTenGod(dayMasterStem, stem),
    elementRelation: getElementRelation(
      STEM_ELEMENTS[stem as keyof typeof STEM_ELEMENTS],
      dayMasterElement,
    ),
    theme: buildAnnualTheme(
      getElementRelation(STEM_ELEMENTS[stem as keyof typeof STEM_ELEMENTS], dayMasterElement),
    ),
  };
}

function findCurrentLuckCycle(
  luckCycles: TimingBaseJson["luckCycles"],
  referenceDate: Date,
  firstStartLocalDateTime: string | null,
  birthTimeZone: string,
): TimingBaseJson["currentLuckCycle"] {
  const currentYear = referenceDate.getUTCFullYear();
  const cycle = firstStartLocalDateTime
    ? selectLuckCycleAtZonedLocalDateTime(
        luckCycles,
        firstStartLocalDateTime,
        birthTimeZone,
        formatInstantInTimeZone(referenceDate, birthTimeZone),
        birthTimeZone,
        referenceDate.toISOString(),
      )
    : luckCycles.find(
        (item) =>
          item.startYear !== null &&
          item.endYear !== null &&
          currentYear >= item.startYear &&
          currentYear <= item.endYear,
      );

  if (!cycle) return null;

  return {
    startAge: cycle.startAge,
    endAge: cycle.endAge,
    startYear: cycle.startYear,
    endYear: cycle.endYear,
    pillar: `${cycle.stem}${cycle.branch}`,
    tenGod: cycle.tenGod,
    elementRelation: cycle.elementRelation,
  };
}

export function calculateTenGod(dayMasterStem: string, targetStem: string): string {
  const dayElement = STEM_ELEMENTS[dayMasterStem as keyof typeof STEM_ELEMENTS];
  const targetElement = STEM_ELEMENTS[targetStem as keyof typeof STEM_ELEMENTS];
  const dayPolarity = STEM_POLARITY[dayMasterStem as keyof typeof STEM_POLARITY];
  const targetPolarity = STEM_POLARITY[targetStem as keyof typeof STEM_POLARITY];

  if (!dayElement || !targetElement || !dayPolarity || !targetPolarity) return "未知";

  const samePolarity = dayPolarity === targetPolarity;

  if (dayElement === targetElement) return samePolarity ? "比肩" : "劫财";
  if (GENERATES[dayElement] === targetElement) return samePolarity ? "食神" : "伤官";
  if (GENERATES[targetElement] === dayElement) return samePolarity ? "偏印" : "正印";
  if (CONTROLS[dayElement] === targetElement) return samePolarity ? "偏财" : "正财";
  if (CONTROLS[targetElement] === dayElement) return samePolarity ? "七杀" : "正官";

  return "未知";
}

function dayMasterStrength(scores: Record<ElementKey, number>, dayMasterElement: ElementKey) {
  const total = Object.values(scores).reduce((sum, value) => sum + value, 0);
  const resourceElement = findGeneratingElement(dayMasterElement);
  const supportRatio = total > 0 ? (scores[dayMasterElement] + scores[resourceElement]) / total : 0;
  if (supportRatio <= 0.32) return "weak";
  if (supportRatio >= 0.55) return "strong";
  return "balanced";
}

function getElementRelation(source: ElementKey, target: ElementKey) {
  if (source === target) return "同气";
  if (GENERATES[source] === target) return "生扶日主";
  if (GENERATES[target] === source) return "日主泄秀";
  if (CONTROLS[source] === target) return "克制日主";
  if (CONTROLS[target] === source) return "日主所克";
  return "关系平稳";
}

function getSeasonSupport(source: ElementKey, target: ElementKey): BaziJson["season"]["dayMasterSupport"] {
  if (source === target || GENERATES[source] === target) return "supported";
  if (GENERATES[target] === source) return "drained";
  if (CONTROLS[source] === target) return "controlled";
  return "neutral";
}

function hiddenStemWeight(index: number): "main" | "middle" | "residual" {
  if (index === 0) return "main";
  if (index === 1) return "middle";
  return "residual";
}

function hiddenStemScore(weight: "main" | "middle" | "residual") {
  if (weight === "main") return 1;
  if (weight === "middle") return 0.5;
  return 0.25;
}

function hiddenStemElementWeight(index: number, count: number) {
  if (count === 1) return 1;
  if (count === 2) return index === 0 ? 0.7 : 0.3;
  if (index === 0) return 0.6;
  if (index === 1) return 0.3;
  return 0.1;
}

function buildTenGodStructureSummary(distribution: Record<string, number>): TenGodsJson["structureSummary"] {
  return {
    output: (distribution.食神 ?? 0) + (distribution.伤官 ?? 0),
    wealth: (distribution.偏财 ?? 0) + (distribution.正财 ?? 0),
    authority: (distribution.七杀 ?? 0) + (distribution.正官 ?? 0),
    resource: (distribution.偏印 ?? 0) + (distribution.正印 ?? 0),
    peer: (distribution.比肩 ?? 0) + (distribution.劫财 ?? 0),
  };
}

function buildAnnualTheme(elementRelation: string) {
  const themes: Record<string, string> = {
    同气: "自我意识和同类竞争被放大，适合稳住边界。",
    生扶日主: "外部支持和恢复力增强，适合学习、修复和承接资源。",
    日主泄秀: "输出表达和创造力增强，适合展示成果但要控制消耗。",
    克制日主: "压力、规则和责任感增强，适合守纪律但忌硬扛。",
    日主所克: "资源调度和现实议题增强，适合处理钱财、项目和结果。",
  };
  return themes[elementRelation] ?? "年度节律平稳，重点看大运与现实反馈。";
}

function findGeneratingElement(element: ElementKey) {
  return ELEMENT_KEYS.find((candidate) => GENERATES[candidate] === element) ?? element;
}

function findControlledBy(element: ElementKey) {
  return ELEMENT_KEYS.find((candidate) => CONTROLS[candidate] === element) ?? element;
}

function emptyElementScores(): Record<ElementKey, number> {
  return {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0,
  };
}

function uniqueElements(elements: ElementKey[]) {
  return Array.from(new Set(elements));
}

function tenGodInterpretationKey(god: string) {
  const keys: Record<string, string> = {
    比肩: "自我、同辈、独立性",
    劫财: "竞争、资源争夺、行动冲动",
    食神: "表达、输出、稳定创造",
    伤官: "突破、锋芒、反规则",
    偏财: "机会、流动资源、商业敏感",
    正财: "稳定收入、责任、执行",
    七杀: "压力、挑战、决断",
    正官: "秩序、职业规则、责任位置",
    偏印: "洞察、非标准学习、孤独感",
    正印: "支持、学习、贵人和系统资源",
  };
  return keys[god] ?? "待观察结构";
}

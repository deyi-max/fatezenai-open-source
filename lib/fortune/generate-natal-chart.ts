import { generateBaziBase } from "@/lib/fortune/bazi";
import { assertExactBirthDetails } from "@/lib/fortune/birth-input-reliability";
import { buildNatalReportZh } from "@/lib/fortune/natal-report";
import { natalChartSchema } from "@/lib/fortune/schema";
import { generateZiweiBase } from "@/lib/fortune/ziwei";
import type { FortuneBirthInput, NatalChart, PatternJson } from "@/lib/fortune/types";

export const FORTUNE_ENGINE_VERSION = "fatezen-fortune-v0.3.5";
export const FORTUNE_GENERATION_SOURCE = "local_lunar_javascript_iztro_rules_v0.3.5";
export const FORTUNE_RULE_VERSION = "fatezen-rules-2026.07";

export function generateNatalChart(input: {
  birthProfileId: string;
  birth: FortuneBirthInput;
  referenceDate?: Date;
}): NatalChart {
  assertExactBirthDetails(input.birth);
  const { bazi, fiveElements, tenGods, timingBase } = generateBaziBase(input.birth, input.referenceDate);
  const { ziwei, palace, sihua } = generateZiweiBase(input.birth);
  const pattern = buildPattern({
    birth: input.birth,
    fiveElements,
    tenGods,
    ziwei,
  });
  const userFacingZh = buildNatalReportZh({
    birth: input.birth,
    bazi,
    ziwei,
    fiveElements,
    tenGods,
    pattern,
    timingBase,
  });
  userFacingZh.calibration = {
    birthPlace: input.birth.birthPlaceFormatted ?? input.birth.birthPlace ?? null,
    latitude: input.birth.latitude ?? null,
    longitude: input.birth.longitude ?? null,
    originalBirthTime: input.birth.birthTime,
    birthUtcOffsetMinutes: bazi.calendar.birthUtcOffsetMinutes ?? null,
    birthInstantUtc: bazi.calendar.birthInstantUtc ?? null,
    adjustedSolarDate: bazi.calendar.adjustedSolarDate ?? input.birth.birthDate,
    trueSolarTime: bazi.calendar.trueSolarTime ?? null,
    trueSolarOffsetMinutes: bazi.calendar.trueSolarOffsetMinutes ?? null,
    trueSolarMethod: bazi.calendar.trueSolarMethod ?? "none",
    notes: bazi.calendar.timeCalibrationNotes ?? [],
  };

  const chart: NatalChart = {
    birthProfileId: input.birthProfileId,
    bazi,
    ziwei,
    fiveElements,
    tenGods,
    palace,
    sihua,
    pattern,
    timingBase,
    userFacingZh,
    engineVersion: FORTUNE_ENGINE_VERSION,
    generationSource: FORTUNE_GENERATION_SOURCE,
  };

  natalChartSchema.parse(chart);
  return chart;
}

function buildPattern(input: {
  birth: FortuneBirthInput;
  fiveElements: NatalChart["fiveElements"];
  tenGods: NatalChart["tenGods"];
  ziwei: NatalChart["ziwei"];
}): PatternJson {
  const notes = [...input.fiveElements.notes];
  if (input.birth.longitude !== null && input.birth.longitude !== undefined) {
    notes.push("已按出生地经度、出生时法定时区与均时差校正为视太阳时。");
  } else {
    notes.push("未选择出生地经纬度，未做真太阳时校正。");
  }
  return {
    ruleVersion: FORTUNE_RULE_VERSION,
    baziPatterns: [
      `日主强弱：${input.fiveElements.balanced ? "相对平衡" : "存在偏旺或偏弱元素"}`,
      `十神重点：${input.tenGods.dominantGods.join("、") || "结构分散"}`,
    ],
    ziweiPatterns: [
      `命宫：${input.ziwei.mingGong}`,
      `身宫：${input.ziwei.shenGong}`,
      `五行局：${input.ziwei.wuxingJuName}`,
    ],
    riskPatterns: [
      input.fiveElements.unfavorable.length > 0
        ? `忌过度放大${input.fiveElements.unfavorable.join("/")}相关状态`
        : "主要风险来自节律不稳和信息过载",
    ],
    strengthPatterns: [
      input.fiveElements.favorable.length > 0
        ? `适合补足${input.fiveElements.favorable.join("/")}相关行动结构`
        : "适合通过稳定方法形成后天优势",
    ],
    confidence: "high",
    notes,
  };
}

import { ELEMENT_LABELS } from "@/lib/fortune/constants";
import type { NatalChart } from "@/lib/fortune/types";
import type { DailyTimingJson } from "@/lib/readings/types";

const RAW_BIRTH_KEYS = new Set([
  "birthDate",
  "birthTime",
  "birthPlace",
  "birth_date",
  "birth_time",
  "birth_place",
  "birthday",
  "出生日期",
  "出生时间",
  "出生地点",
]);

export type SafeExpressionContext = {
  engine: {
    mode: "local_calculation_then_expression";
    localEngineVersion: string;
    generationSource: string;
    privacy: {
      excludesRawBirthData: true;
      allowedPersonalInputs: string[];
      blockedPersonalInputs: string[];
    };
  };
  natal: {
    dayMaster: string;
    dayMasterStrength: NatalChart["bazi"]["dayMaster"]["strengthLevel"];
    fiveElements: {
      dominant: string[];
      weak: string[];
      favorable: string[];
      unfavorable: string[];
    };
    tenGods: {
      dominant: string[];
      structureSummary: NatalChart["tenGods"]["structureSummary"];
    };
    ziwei: {
      mingGong: string;
      shenGong: string;
      mingTriad: string[];
      sihua: NatalChart["sihua"];
    };
    pattern: NatalChart["pattern"];
  };
  timing: DailyTimingJson;
  expressionRules: {
    requiredTone: "professional_hardcore";
    prohibitedClaims: string[];
    requiredDisclaimer: string;
  };
};

export function buildDailyExpressionContext(input: {
  chart: NatalChart;
  timing: DailyTimingJson;
  generationSource: string;
}): SafeExpressionContext {
  return assertSafeExpressionContext({
    engine: buildEngineContext(input.chart, input.generationSource),
    natal: buildNatalExpressionContext(input.chart),
    timing: input.timing,
    expressionRules: buildExpressionRules(),
  });
}

export function assertSafeExpressionContext<T>(context: T): T {
  const blockedPath = findRawBirthDataKey(context);
  if (blockedPath) {
    throw new Error(`Expression context contains raw birth data key: ${blockedPath}`);
  }
  return context;
}

function buildEngineContext(chart: NatalChart, generationSource: string): SafeExpressionContext["engine"] {
  return {
    mode: "local_calculation_then_expression",
    localEngineVersion: chart.engineVersion,
    generationSource,
    privacy: {
      excludesRawBirthData: true,
      allowedPersonalInputs: [
        "本地命理算法产出的四柱、五行、十神、紫微、四化、格局与节律摘要",
        "用户选择的标准行动场景",
      ],
      blockedPersonalInputs: ["原始出生日期", "原始出生时间", "原始出生地点", "用户ID", "邮箱"],
    },
  };
}

function buildNatalExpressionContext(chart: NatalChart): SafeExpressionContext["natal"] {
  return {
    dayMaster: `${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}`,
    dayMasterStrength: chart.bazi.dayMaster.strengthLevel,
    fiveElements: {
      dominant: chart.fiveElements.dominant.map(labelElement),
      weak: chart.fiveElements.weak.map(labelElement),
      favorable: chart.fiveElements.favorable.map(labelElement),
      unfavorable: chart.fiveElements.unfavorable.map(labelElement),
    },
    tenGods: {
      dominant: chart.tenGods.dominantGods,
      structureSummary: chart.tenGods.structureSummary,
    },
    ziwei: {
      mingGong: chart.ziwei.mingGong,
      shenGong: chart.ziwei.shenGong,
      mingTriad: chart.ziwei.palaceGroups.mingTriad,
      sihua: chart.sihua,
    },
    pattern: chart.pattern,
  };
}

function buildExpressionRules(): SafeExpressionContext["expressionRules"] {
  return {
    requiredTone: "professional_hardcore",
    prohibitedClaims: [
      "绝对化承诺发财、结婚、分手、疾病或灾祸",
      "替代法律、医疗、财务、投资等专业意见",
      "制造恐惧或诱导用户冲动行动",
    ],
    requiredDisclaimer:
      "内容基于传统命理结构和时间节律生成，仅提供行动时机参考，不构成法律、医疗、财务、投资或其他专业建议；最终决定仍由用户作出。",
  };
}

function labelElement(element: keyof typeof ELEMENT_LABELS) {
  return ELEMENT_LABELS[element];
}

function findRawBirthDataKey(value: unknown, path = "context"): string | null {
  if (!value || typeof value !== "object") return null;

  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const nestedPath = findRawBirthDataKey(value[index], `${path}[${index}]`);
      if (nestedPath) return nestedPath;
    }
    return null;
  }

  for (const [key, nested] of Object.entries(value)) {
    if (RAW_BIRTH_KEYS.has(key)) return `${path}.${key}`;
    const nestedPath = findRawBirthDataKey(nested, `${path}.${key}`);
    if (nestedPath) return nestedPath;
  }

  return null;
}

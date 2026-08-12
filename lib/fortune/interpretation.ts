import { ELEMENT_LABELS } from "@/lib/fortune/constants";
import type { NatalChart } from "@/lib/fortune/types";

type InsightLine = {
  phenomenon: string;
  risk: string;
  advice: string;
};

type DriveKey = keyof NatalChart["tenGods"]["structureSummary"];

const DRIVE_ORDER: DriveKey[] = [
  "authority",
  "resource",
  "output",
  "wealth",
  "peer",
];

const DRIVE_INSIGHTS: Record<
  DriveKey,
  InsightLine & { headline: string; label: string }
> = {
  authority: {
    label: "规则与责任",
    headline: "你会先确认标准和责任，再决定是否推进。",
    phenomenon: "你更容易被清楚的目标、责任和完成标准驱动。",
    risk: "规则不清时，你可能反复确认，或把责任全部扛在自己身上。",
    advice: "先写下最低完成标准、负责人和截止时间，再开始行动。",
  },
  resource: {
    label: "理解与准备",
    headline: "你会先理解全貌，再决定是否投入。",
    phenomenon: "你习惯先收集信息、建立理解，再进入行动。",
    risk: "信息越多越可能继续研究，把准备误当成推进。",
    advice: "给研究设定截止时间，到点后用一个小实验验证判断。",
  },
  output: {
    label: "表达与创造",
    headline: "你需要先看见表达空间，行动力才会被调动。",
    phenomenon: "你更容易通过表达、创作和解决问题形成影响力。",
    risk: "想法来得快时，可能在条件尚未确认前就开始扩张。",
    advice: "先交付一个可检查版本，再根据真实反馈继续放大。",
  },
  wealth: {
    label: "结果与资源",
    headline: "你会先判断投入能否形成真实结果。",
    phenomenon: "你对资源、效率和现实回报较敏感，倾向把想法落到结果。",
    risk: "短期压力可能让你过度关注回报，低估长期积累。",
    advice: "先设损失上限和验证周期，只扩大已经看懂的机会。",
  },
  peer: {
    label: "自主与协作",
    headline: "你会先确认彼此是否平等可靠，再真正合作。",
    phenomenon: "你重视自主判断，也在意合作中的角色、边界和公平。",
    risk: "竞争感或边界不清时，容易独自承担或直接退出。",
    advice: "合作开始前先说清角色、决策权和退出条件。",
  },
};

export function buildDecisionInsight(chart: NatalChart) {
  const drive = dominantDrive(chart);
  const insight = DRIVE_INSIGHTS[drive];
  const strength = strengthInsight(chart.bazi.dayMaster.strengthLevel);

  return {
    headline: insight.headline,
    summary: `${insight.phenomenon}${strength.phenomenon}`,
    cards: [
      {
        label: "思考方式",
        value: insight.label,
        detail: insight.phenomenon,
      },
      {
        label: "决策方式",
        value: strength.label,
        detail: strength.phenomenon,
      },
      {
        label: "压力反应",
        value: riskLabel(drive),
        detail: insight.risk,
      },
      {
        label: "调整方向",
        value: "形成下一步",
        detail: insight.advice,
      },
    ],
  };
}

export function buildRecurringPatterns(chart: NatalChart) {
  const drive = dominantDrive(chart);
  const insight = DRIVE_INSIGHTS[drive];
  const strength = strengthInsight(chart.bazi.dayMaster.strengthLevel);
  const element = elementInsight(chart);

  return [
    {
      mode: insight.phenomenon,
      risk: insight.risk,
      advice: insight.advice,
    },
    {
      mode: strength.phenomenon,
      risk: strength.risk,
      advice: strength.advice,
    },
    {
      mode: element.phenomenon,
      risk: element.risk,
      advice: element.advice,
    },
  ];
}

export function buildSelectionPatternInsight(chart: NatalChart) {
  const drive = dominantDrive(chart);
  const insight = DRIVE_INSIGHTS[drive];
  const strength = strengthInsight(chart.bazi.dayMaster.strengthLevel);

  return {
    headline: insight.headline,
    why: [
      insight.phenomenon,
      `日主处于${strength.label}状态，所以你更容易${strength.phenomenon}`,
    ],
    sections: [
      {
        label: "这种模式的优势",
        text: advantageForDrive(drive),
      },
      {
        label: "这种模式的代价",
        text: insight.risk,
      },
      {
        label: "如何调整",
        text: insight.advice,
      },
    ],
  };
}

export function buildLifeInsightSections(chart: NatalChart) {
  const drive = dominantDrive(chart);
  const driveInsight = DRIVE_INSIGHTS[drive];
  const element = elementInsight(chart);
  const dayMaster = `${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}`;
  const ming = palaceIdentity(chart, "ming");
  const shen = palaceIdentity(chart, "shen");
  const currentCycle = chart.timingBase.currentLuckCycle;

  return [
    {
      title: "核心性格与行为模式",
      phenomenon: driveInsight.phenomenon,
      risk: driveInsight.risk,
      advice: driveInsight.advice,
      source: `来源：日主${dayMaster} / ${driveInsight.label}十神结构`,
    },
    {
      title: "你的核心优势",
      phenomenon:
        chart.userFacingZh.strengths[0] ??
        advantageForDrive(drive),
      risk: "优势被过度使用时，也可能变成单一标准或行动惯性。",
      advice: "保留你的强项，同时用一个相反视角检查盲区。",
      source: `来源：${labelElements(chart.fiveElements.dominant) || "五行整体"} / 命宫${ming}`,
    },
    {
      title: "容易卡住的地方",
      phenomenon: element.phenomenon,
      risk: element.risk,
      advice: element.advice,
      source: `来源：${labelElements(chart.fiveElements.weak) || "五行平衡"} / 十神结构`,
    },
    {
      title: "事业与工作方式",
      phenomenon: chart.userFacingZh.career.direction,
      risk:
        chart.userFacingZh.career.warnings[0] ??
        "目标和责任不清时，专业能力容易被无效协调消耗。",
      advice:
        chart.userFacingZh.career.suitableModes[0] ??
        "先明确目标、边界和验收方式，再稳定输出。",
      source: `来源：命宫${ming} / 身宫${shen} / ${driveInsight.label}结构`,
    },
    {
      title: "财务与资源模式",
      phenomenon: chart.userFacingZh.wealth.pattern,
      risk:
        chart.userFacingZh.wealth.risks[0] ??
        "短期压力可能放大对机会或确定性的追逐。",
      advice:
        chart.userFacingZh.wealth.strengths[0] ??
        "先确认风险上限、现金流和验证周期。",
      source: `来源：财富十神 ${chart.tenGods.structureSummary.wealth.toFixed(2)} / 五行流动`,
    },
    {
      title: "关系与亲密模式",
      phenomenon: chart.userFacingZh.love.pattern,
      risk:
        chart.userFacingZh.love.risks[0] ??
        "没有提前表达需求时，失望容易累积成突然退出。",
      advice:
        chart.userFacingZh.love.needs[0] ??
        "把边界和期待说成具体请求，再观察对方是否稳定回应。",
      source: `来源：命宫${ming} / 身宫${shen} / 同行十神 ${chart.tenGods.structureSummary.peer.toFixed(2)}`,
    },
    {
      title: "人生节奏",
      phenomenon: currentCycle
        ? `当前大运为${currentCycle.pillar}，阶段重点与${currentCycle.tenGod}相关。`
        : "出生资料不足以稳定计算大运，当前只展示本命与年度节奏。",
      risk: currentCycle
        ? `把阶段性的“${currentCycle.elementRelation}”感受当成永久结论。`
        : "在资料不完整时过度解读长期阶段。",
      advice: currentCycle
        ? cycleAdvice(currentCycle.tenGod)
        : "补充必要出生资料后再看长期阶段；当前只用短周期做参考。",
      source: "来源：大运节奏 / 本命结构",
    },
  ];
}

function dominantDrive(chart: NatalChart): DriveKey {
  return DRIVE_ORDER.reduce((best, key) =>
    chart.tenGods.structureSummary[key] >
    chart.tenGods.structureSummary[best]
      ? key
      : best,
  );
}

function strengthInsight(level: NatalChart["bazi"]["dayMaster"]["strengthLevel"]) {
  if (level === "strong") {
    return {
      label: "主见较强",
      phenomenon: "先按自己的标准判断，再决定是否接受外部意见。",
      risk: "压力下容易把坚持变成封闭，忽略新证据。",
      advice: "重大决定主动找一个反方证据，确认后再推进。",
    };
  }
  if (level === "weak") {
    return {
      label: "先找支点",
      phenomenon: "先确认资源、支持和安全边界，再承担更大投入。",
      risk: "支持不足时容易反复犹豫，低估自己能完成的部分。",
      advice: "先补一个关键资源，再完成最小可行动步骤。",
    };
  }
  return {
    label: "平衡判断",
    phenomenon: "同时考虑自己、他人和现实条件，再寻找可持续方案。",
    risk: "选项过多时，容易在平衡各方中拖慢决定。",
    advice: "先确定最重要的一条标准，用它排除次要选项。",
  };
}

function elementInsight(chart: NatalChart): InsightLine {
  const weak = labelElements(chart.fiveElements.weak);
  const dominant = labelElements(chart.fiveElements.dominant);
  if (weak) {
    return {
      phenomenon: `当任务需要持续调用${weak}相关能力时，你更容易感觉费力。`,
      risk: "压力下可能用自己的强项过度补偿，反而让节奏更失衡。",
      advice: `把${weak}相关任务拆小，并通过流程、工具或协作补足。`,
    };
  }
  return {
    phenomenon: `${dominant || "多种五行"}较容易被调动，你会自然依赖熟悉的处理方式。`,
    risk: "长期只用同一种方式解决问题，容易忽略情境已经变化。",
    advice: "每次复盘时问一次：这次是否需要换一种方法。",
  };
}

function labelElements(elements: string[]) {
  return elements
    .map(
      (element) =>
        ELEMENT_LABELS[element as keyof typeof ELEMENT_LABELS],
    )
    .filter(Boolean)
    .join("、");
}

function palaceIdentity(chart: NatalChart, type: "ming" | "shen") {
  const palace = chart.ziwei.palaces.find((item) =>
    type === "ming" ? item.isMingGong : item.isShenGong,
  );
  return (
    palace?.mainStars[0] ??
    (type === "ming" ? chart.ziwei.mingGong : chart.ziwei.shenGong)
  );
}

function riskLabel(drive: DriveKey) {
  const labels: Record<DriveKey, string> = {
    authority: "责任收紧",
    resource: "继续分析",
    output: "急于表达",
    wealth: "追求结果",
    peer: "保护边界",
  };
  return labels[drive];
}

function advantageForDrive(drive: DriveKey) {
  const copy: Record<DriveKey, string> = {
    authority: "你能把模糊任务变成标准、责任和稳定交付。",
    resource: "你能通过理解和学习，降低重要决定里的盲目性。",
    output: "你能把复杂问题转成表达、作品或可见结果。",
    wealth: "你能较快识别资源是否能形成现实价值。",
    peer: "你能保持自主判断，并对合作中的公平与边界保持敏感。",
  };
  return copy[drive];
}

function cycleAdvice(tenGod: string) {
  if (tenGod.includes("印")) return "把学习、修复和经验沉淀成长期能力。";
  if (tenGod.includes("官") || tenGod.includes("杀"))
    return "先建立秩序和责任边界，再扩大承担。";
  if (tenGod.includes("财")) return "把资源安排放到可持续现金流和真实结果上。";
  if (tenGod.includes("食") || tenGod.includes("伤"))
    return "增加表达和输出，但先明确交付边界。";
  return "保持自主判断，同时避免把竞争感变成长期消耗。";
}

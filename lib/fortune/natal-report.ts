import { ELEMENT_LABELS } from "@/lib/fortune/constants";
import type {
  BaziJson,
  FiveElementsJson,
  FortuneBirthInput,
  NatalUserFacingZh,
  PatternJson,
  TenGodsJson,
  TimingBaseJson,
  ZiweiJson,
} from "@/lib/fortune/types";

const DISCLAIMER =
  "本报告基于传统命理结构生成，只说明与当前行动有关的结构倾向，不代表对人格或人生的完整理解，也不构成法律、医疗、财务、投资或其他专业建议。";

export function buildNatalReportZh(input: {
  birth: FortuneBirthInput;
  bazi: BaziJson;
  ziwei: ZiweiJson;
  fiveElements: FiveElementsJson;
  tenGods: TenGodsJson;
  pattern: PatternJson;
  timingBase: TimingBaseJson;
}): NatalUserFacingZh {
  const dayElement = ELEMENT_LABELS[input.bazi.dayMaster.element];
  const mainGods = input.tenGods.dominantGods.length > 0 ? input.tenGods.dominantGods.join("、") : "结构相对分散";
  const mingMainStars = input.ziwei.mingGongMainStars ?? [];
  const mingPosition = `${input.ziwei.mingGongBranch || "待定"}位${mingMainStars.length > 0 ? `（主星${mingMainStars.join("、")}）` : "（空宫，需借对宫）"}`;
  const shenPosition = `${input.ziwei.shenGongBranch || "待定"}位${(input.ziwei.shenGongMainStars ?? []).length > 0 ? `（主星${input.ziwei.shenGongMainStars?.join("、")}）` : ""}`;
  const focusLabel = focusAreaLabel(input.birth.focusArea);

  return {
    summary: `你的日主为${input.bazi.dayMaster.stem}${dayElement}，紫微命宫在${mingPosition}，身宫在${shenPosition}。系统综合八字五行、十神和紫微十二宫，观察你的${focusLabel}相关长期模式，再用每日节律提供当下行动参考。`,
    personality: `八字日主显示你的基础驱动力来自${dayElement}的运行方式；十神中${mainGods}较突出，说明你在处理压力、资源和关系时有稳定的重复模式。紫微命宫主星${mingMainStars.length > 0 ? mingMainStars.join("、") : "暂未形成强主星信号"}，更适合结合十二宫整体观察，而不是只看单颗星。`,
    strengths: buildStrengths(input),
    pitfalls: buildPitfalls(input),
    career: {
      direction: `事业上更适合围绕${focusLabel}建立长期优势。当前结构显示，你需要把天赋转成稳定方法，而不是只凭临场状态推进。`,
      suitableModes: [
        "适合先建立判断框架，再做关键行动。",
        "适合把经验沉淀为可复用流程，减少每次从零判断。",
        `五行喜用倾向可优先补${labelElements(input.fiveElements.favorable) || "平衡元素"}相关的行为模式。`,
      ],
      warnings: [
        "不宜只凭一时情绪做职业选择。",
        "遇到机会时要区分长期积累和短期刺激。",
        "当忌神相关状态被触发时，容易在沟通、节奏或资源分配上失衡。",
      ],
    },
    wealth: {
      pattern: `财务与资源模式不判断单点收益，而看资源承接能力。你的十神结构里${mainGods}较明显，相关判断要结合执行稳定性、现实条件和风险边界。`,
      strengths: [
        "适合把钱财决策拆成周期、风险和现金流。",
        "当五行处于补足状态时，更容易做出稳健选择。",
      ],
      risks: [
        "不适合把命理解读当成投资买卖信号。",
        "情绪波动时容易高估短期机会。",
      ],
    },
    love: {
      pattern: "感情模式重点看自我需求、关系边界和沟通方式。命宫与身宫共同提示，亲密关系里既要看吸引，也要看长期相处的节奏是否一致。",
      needs: [
        "需要能稳定沟通的人，而不是只提供短期情绪刺激的人。",
        "需要在关系推进前确认边界、责任和真实期待。",
      ],
      risks: [
        "容易把阶段性不安误判成关系本质问题。",
        "不宜用单日时机判断决定分合，应结合关系事实和真实沟通。",
      ],
    },
    relationships: {
      socialStyle: "人际上适合减少无效消耗，保留能互相成事的关系。",
      collaborationStyle: "合作中更适合明确规则、角色和交付边界。",
      warnings: [
        "当压力过高时，容易把判断变成防御。",
        "关系判断要结合事实反馈，不只看感觉。",
      ],
    },
    self: {
      innerDrive: `你的内在驱动力与${dayElement}日主、命宫结构有关，核心不是追求玄学结论，而是看清自己如何稳定发挥。`,
      stressPattern: buildStressPattern(input.fiveElements),
      recoveryAdvice: `优先补足${labelElements(input.fiveElements.favorable) || "节律稳定"}相关的生活结构，例如作息、信息输入、身体恢复和重要任务排序。`,
    },
    currentYearBrief: {
      year: input.timingBase.currentYear.year,
      theme: `今年流年为${input.timingBase.currentYear.pillar}，与日主关系为${input.timingBase.currentYear.relationToDayMaster}。`,
      opportunities: [
        "适合把长期问题拆成可以验证的小周期。",
        "适合观察哪些机会能真实增加积累。",
      ],
      cautions: [
        "避免把短期波动当成最终结论。",
        "重要决定需要结合现实信息和专业建议。",
      ],
    },
    disclaimer: DISCLAIMER,
  };
}

function buildStrengths(input: {
  fiveElements: FiveElementsJson;
  tenGods: TenGodsJson;
  ziwei: ZiweiJson;
}) {
  const dominant = labelElements(input.fiveElements.dominant);
  return [
    dominant ? `五行中${dominant}信号较明显，说明相关行动方式更容易被调动。` : "五行分布相对分散，适合靠后天结构建立稳定性。",
    input.tenGods.dominantGods.length > 0
      ? `十神中${input.tenGods.dominantGods.join("、")}较突出，适合把这些模式转化成优势。`
      : "十神没有单一强势倾向，适合多维度观察。",
      `紫微命宫在${input.ziwei.mingGongBranch || "待定"}位${(input.ziwei.mingGongMainStars ?? []).length > 0 ? `，主星为${input.ziwei.mingGongMainStars?.join("、")}` : "，为空宫，需结合对宫与三方"}，可作为长期性格和人生课题的观察入口。`,
  ];
}

function buildPitfalls(input: {
  birth: FortuneBirthInput;
  fiveElements: FiveElementsJson;
  pattern: PatternJson;
}) {
  const weak = labelElements(input.fiveElements.weak);
  const base = [
    weak ? `${weak}偏弱时，相关领域容易表现为犹豫、过度补偿或节奏不稳。` : "五行没有明显缺口时，主要风险来自节律失衡而非单一短板。",
    "遇到重大选择时，不宜只看某一天的情绪和外部刺激。",
  ];

  if (input.birth.birthTimeUnknown) {
    base.push("出生时间未知，时柱、身宫和部分时辰相关判断需要保守看待。");
  }

  return [...base, ...input.pattern.notes.slice(0, 2)];
}

function buildStressPattern(fiveElements: FiveElementsJson) {
  const unfavorable = labelElements(fiveElements.unfavorable);
  if (!unfavorable) return "压力主要来自节奏混乱和目标过多，需要用稳定安排降低内耗。";
  return `当${unfavorable}相关状态过强时，容易出现内耗、急躁或判断失衡，需要先降噪再决策。`;
}

function labelElements(elements: string[]) {
  return elements.map((element) => ELEMENT_LABELS[element as keyof typeof ELEMENT_LABELS]).filter(Boolean).join("、");
}

function focusAreaLabel(focusArea: FortuneBirthInput["focusArea"]) {
  const labels: Record<FortuneBirthInput["focusArea"], string> = {
    career: "事业",
    love: "感情",
    wealth: "财务与资源",
    self: "自我",
  };
  return labels[focusArea];
}

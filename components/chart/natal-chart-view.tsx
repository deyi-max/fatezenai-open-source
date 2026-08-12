"use client";

import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import { NatalChartShareCard } from "@/components/chart/natal-chart-share-card";
import { SiteFooter } from "@/components/navigation/site-footer";
import { Surface } from "@/components/ui/surface";
import { ELEMENT_KEYS, ELEMENT_LABELS, TEN_GODS } from "@/lib/fortune/constants";
import {
  buildDecisionInsight,
  buildLifeInsightSections,
  buildRecurringPatterns,
  buildSelectionPatternInsight,
} from "@/lib/fortune/interpretation";
import type { ElementKey, NatalChart, Pillar, ZiweiPalace } from "@/lib/fortune/types";

const FORMATION_TABS = [
  { key: "overview", code: "A", label: "总览", caption: "多系统汇流", description: "出生信息经过校正后，同时进入八字、五行、十神与紫微系统。" },
  { key: "bazi", code: "B", label: "八字", caption: "四柱命盘", description: "用年、月、日、时四柱定位底层结构，并从日柱识别日主。" },
  { key: "elements", code: "C", label: "五行", caption: "能量关系", description: "用木火土金水的强弱与相互关系解释能力偏向。" },
  { key: "tenGods", code: "D", label: "十神", caption: "行为驱动力", description: "用十神结构解释思考、规则、表达、压力与资源获取方式。" },
  { key: "ziwei", code: "E", label: "紫微", caption: "十二宫主线", description: "用命宫、身宫与十二宫补充人生主线和现实行动方式。" },
  { key: "fusion", code: "F", label: "融合", caption: "FateZen Core", description: "把多套东方命理模型融合成可用于 Today 行动时机判断的基础命盘。" },
] as const;

type FormationTab = (typeof FORMATION_TABS)[number]["key"];

const elementTone: Record<ElementKey, string> = {
  wood: "var(--ds-color-status-success)",
  fire: "var(--ds-color-status-destructive)",
  earth: "var(--ds-color-status-warning)",
  metal: "var(--ds-color-text-muted)",
  water: "var(--ds-color-status-info)",
};

const elementMeaning: Record<ElementKey, string> = {
  wood: "成长与学习",
  fire: "表达与行动",
  earth: "稳定与承载",
  metal: "规则与执行",
  water: "观察与适应",
};

export function NatalChartView({ chart }: { chart: NatalChart }) {
  const coreCode = getCoreCode(chart);

  return (
    <main className="mx-auto grid w-full max-w-[var(--ds-layout-container-product)] gap-7 px-5 py-8 md:gap-8 md:px-10 md:py-12">
      <IdentityHero chart={chart} coreCode={coreCode} />
      <SystemSeesPanel chart={chart} />
      <TrustSentencesPanel chart={chart} />
      <MirrorMomentPanel chart={chart} coreCode={coreCode} />
      <LifeInsightPanel chart={chart} />
      <LongCyclePanel chart={chart} />
      <CoreFormationPanel chart={chart} coreCode={coreCode} />
      <DayMasterIdentityPanel chart={chart} />
      <TodayBridgePanel />
      <p className="text-xs leading-6 text-[var(--ds-color-text-muted)]">{chart.userFacingZh.disclaimer}</p>
      <NatalChartShareCard chart={chart} />
      <SiteFooter />
    </main>
  );
}

function IdentityHero({ chart, coreCode }: { chart: NatalChart; coreCode: string }) {
  const decision = buildDecisionInsight(chart);
  const identityItems = [
    { label: getDayMasterLabel(chart), detail: "核心性格" },
    { label: getMingGongLabel(chart), detail: "看世界的方式" },
    { label: getShenGongLabel(chart), detail: "行动方式" },
  ];

  return (
    <section className="border border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ds-color-border-default)] px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)] md:px-8">
        <span>Personal Structure Record</span>
        <span>Chart / V1</span>
      </header>
      <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
        <div className="border-b border-[var(--ds-color-border-strong)] p-6 md:p-10 lg:border-b-0 lg:border-r">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)]">个人结构档案</p>
          <h1 className="mt-7 text-5xl font-black leading-[0.92] tracking-[-0.06em] text-[var(--ds-color-text-primary)] md:text-7xl">
            你的东方命盘
            <br />
            已完成推演。
          </h1>
          <p className="mt-8 max-w-3xl text-base leading-8 text-[var(--ds-color-text-muted)]">
            它不是确定未来的预言，而是一份由出生时间与地点形成的个人结构档案，用于理解性格底层、行动方式和时机节奏。
          </p>
          <div className="mt-10 border-t border-[var(--ds-color-border-default)]">
            <p className="py-4 text-xs font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">Core Code</p>
            <p className="border-y border-[var(--ds-color-border-default)] py-6 text-3xl font-black tracking-[-0.04em] text-[var(--ds-color-text-primary)]">{coreCode}</p>
            <p className="pt-6 text-sm font-black leading-7 text-[var(--ds-color-text-primary)]">核心判断：{decision.headline}</p>
          </div>
        </div>
        <div>
          <div className="grid grid-cols-3 border-b border-[var(--ds-color-border-default)]">
            {identityItems.map((item, index) => (
              <div key={item.label} className="border-r border-[var(--ds-color-border-default)] p-4 last:border-r-0 md:p-5">
                <p className="fz-display-number text-[10px] text-[var(--ds-color-text-muted)]">0{index + 1}</p>
                <p className="mt-4 text-sm font-black leading-5 text-[var(--ds-color-text-primary)]">{item.label}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">{item.detail}</p>
              </div>
            ))}
          </div>
          <HeroEvidencePanel chart={chart} coreCode={coreCode} />
        </div>
      </div>
    </section>
  );
}

function HeroEvidencePanel({ chart, coreCode }: { chart: NatalChart; coreCode: string }) {
  const calendar = chart.bazi.calendar;
  const calibration = chart.userFacingZh.calibration;
  const trueSolarTime = calibration?.trueSolarTime ?? calendar.trueSolarTime ?? null;
  const originalBirthTime = calendar.originalBirthTime ?? calibration?.originalBirthTime ?? null;
  const birthPlace = compactBirthPlace(calibration?.birthPlace ?? calendar.birthPlaceFormatted ?? "未记录");
  const birthLatitude = formatLatitude(calibration?.latitude ?? calendar.latitude ?? null);
  const dominantElements = labelElements(chart.fiveElements.dominant) || "五行平衡";
  const weakElements = labelElements(chart.fiveElements.weak) || "无明显偏弱";
  const steps = [
    {
      label: "出生时间",
      title: `${calendar.solarDate} ${calendar.originalBirthTime ?? ""}`.trim(),
      detail: "用这一天和这一刻，推算命盘的年、月、日、时结构",
    },
    {
      label: "出生地点",
      title: birthPlace,
      detail: `${birthLatitude} · 用于校正时区与经度差`,
    },
    {
      label: "真太阳时校正",
      title: trueSolarTime && originalBirthTime ? `${originalBirthTime} → ${trueSolarTime}` : "待校正",
      detail: trueSolarTime ? "按出生地经度换算后的当地太阳时间" : "需要出生地经度后完成校正",
    },
    {
      label: "八字四柱",
      title: getPillarStemLine(chart),
      detail: "把你的出生时间拆成年、月、日、时；形成八字四柱，继续推演日主与五行结构",
    },
    {
      label: "五行结构",
      title: `${dominantElements} / ${weakElements}`,
      detail: "从四柱中看五行强弱，用来判断你的能量偏向",
    },
    {
      label: "紫微结构",
      title: `${getMingGongLabel(chart)} × ${getShenGongLabel(chart)}`,
      detail: `结合命宫与身宫；形成${getMingGongLabel(chart)} × ${getShenGongLabel(chart)}，命宫看世界，身宫看行动`,
    },
    {
      label: "最终命盘摘要",
      title: coreCode,
      detail: `把前面的八字、五行、紫微合并；形成${coreCode}，作为你的核心结构`,
      highlight: true,
    },
  ];

  return (
    <div className="p-6 md:p-8">
      <div className="grid gap-6">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">推演依据</p>
          <h2 className="mt-4 text-3xl font-black tracking-[-0.04em] text-[var(--ds-color-text-primary)]">从出生信息到个人结构</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">每一步都说明输入、变换与输出，不用神秘图像替代依据。</p>
        </div>

        <div className="border-t border-[var(--ds-color-border-strong)]">
          {steps.map((step, index) => (
            <HeroEvidenceStep key={step.label} index={index + 1} {...step} />
          ))}
        </div>
      </div>
    </div>
  );
}

function HeroEvidenceStep({
  index,
  label,
  title,
  detail,
  highlight = false,
}: {
  index: number;
  label: string;
  title: string;
  detail: string;
  highlight?: boolean;
}) {
  return (
    <div className={`grid gap-3 border-b border-[var(--ds-color-border-default)] py-4 sm:grid-cols-[44px_1fr] ${highlight ? "bg-[var(--ds-color-action-subtle)]" : ""}`}>
      <div className="fz-display-number text-xs text-[var(--ds-color-text-muted)]">0{index}</div>
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[var(--ds-color-text-muted)]">{label}</p>
        <p className="mt-2 text-base font-black leading-6 text-[var(--ds-color-text-primary)]">{title}</p>
        <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">{detail}</p>
      </div>
    </div>
  );
}

function CoreFormationPanel({ chart, coreCode }: { chart: NatalChart; coreCode: string }) {
  const [active, setActive] = useState<FormationTab>("overview");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeMeta = FORMATION_TABS.find((tab) => tab.key === active) ?? FORMATION_TABS[0];

  function selectTab(index: number) {
    const nextTab = FORMATION_TABS[index];
    setActive(nextTab.key);
    tabRefs.current[index]?.focus();
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab((index + 1) % FORMATION_TABS.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab((index - 1 + FORMATION_TABS.length) % FORMATION_TABS.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(FORMATION_TABS.length - 1);
    }
  }

  return (
    <Surface className="grid gap-6 overflow-hidden p-5 md:p-7" elevation="overlay" tone="base">
      <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Destiny Star Map</p>
          <h2 className="mt-2 text-3xl font-bold text-[var(--ds-color-text-primary)]">你的命盘如何被推演出来</h2>
        </div>
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)] lg:text-right">
          出生信息进入系统后，会分别进入八字、五行、十神与紫微模型，最终融合成一张可理解、可使用的 FateZen Core Chart。这里不是普通流程图，而是 FateZen 的命盘推演地图。
        </p>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="命盘推演模型">
        {FORMATION_TABS.map((tab, index) => (
          <button
            key={tab.key}
            type="button"
            id={`formation-tab-${tab.key}`}
            role="tab"
            ref={(element) => { tabRefs.current[index] = element; }}
            onClick={() => setActive(tab.key)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={`grid min-w-[126px] shrink-0 cursor-pointer gap-1 rounded-[var(--ds-radius-lg)] border px-4 py-3 text-left transition ${
              active === tab.key
                ? "border-[var(--ds-color-action-default)] bg-[var(--ds-color-action-default)] text-[var(--ds-color-action-on-action)]"
                : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)]"
            }`}
            aria-selected={active === tab.key}
            aria-controls={`formation-panel-${tab.key}`}
            tabIndex={active === tab.key ? 0 : -1}
          >
            <span className={`text-xs font-black uppercase tracking-[0.22em] ${active === tab.key ? "text-[var(--ds-color-action-on-action)]" : "text-[var(--ds-color-action-default)]"}`}>
              {tab.code}
            </span>
            <span className="text-base font-bold leading-none">{tab.label}</span>
            <span className={`text-xs font-semibold ${active === tab.key ? "text-[var(--ds-color-action-on-action)]" : "text-[var(--ds-color-text-muted)]"}`}>{tab.caption}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3 md:grid-cols-[0.3fr_1fr] md:items-center">
        <div className="rounded-[var(--ds-radius-lg)] bg-[var(--ds-color-action-subtle)] px-4 py-3">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[var(--ds-color-action-default)]">Model {activeMeta.code}</p>
          <p className="mt-1 text-lg font-bold text-[var(--ds-color-text-primary)]">{activeMeta.label} · {activeMeta.caption}</p>
        </div>
        <p className="px-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">{activeMeta.description}</p>
      </div>

      <div
        id={`formation-panel-${active}`}
        role="tabpanel"
        aria-labelledby={`formation-tab-${active}`}
        className="min-h-[520px] rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:min-h-[690px] md:p-6"
      >
        {active === "overview" ? <OverviewStructureMap chart={chart} coreCode={coreCode} /> : null}
        {active === "bazi" ? <BaziPillarChart chart={chart} /> : null}
        {active === "elements" ? <FiveElementMatrix chart={chart} /> : null}
        {active === "tenGods" ? <TenGodGalaxy chart={chart} /> : null}
        {active === "ziwei" ? <ZiweiStarMap chart={chart} /> : null}
        {active === "fusion" ? <FusionLayer chart={chart} coreCode={coreCode} /> : null}
      </div>
    </Surface>
  );
}

function OverviewStructureMap({ chart, coreCode }: { chart: NatalChart; coreCode: string }) {
  const calibration = chart.userFacingZh.calibration;
  const birthPlace = calibration?.birthPlace ?? chart.bazi.calendar.birthPlaceFormatted ?? "出生地";
  const nodes = [
    { label: "出生日期", value: chart.bazi.calendar.solarDate, x: "13%", y: "18%" },
    { label: "出生时间", value: calibration?.originalBirthTime ?? "未记录", x: "30%", y: "8%" },
    { label: "出生地点", value: birthPlace, x: "68%", y: "10%" },
    { label: "真太阳时", value: calibration?.trueSolarTime ?? "待校正", x: "86%", y: "28%" },
    { label: "八字", value: getPillarLine(chart), x: "77%", y: "62%" },
    { label: "五行", value: labelElements(chart.fiveElements.dominant) || "平衡", x: "58%", y: "80%" },
    { label: "十神", value: chart.tenGods.dominantGods.slice(0, 2).join("、") || "结构分散", x: "34%", y: "79%" },
    { label: "紫微", value: `${chart.ziwei.mingGong} / ${chart.ziwei.shenGong}`, x: "12%", y: "60%" },
    { label: "Today", value: "每日时机", x: "20%", y: "38%" },
    { label: "当前周期", value: "每日变化", x: "76%", y: "42%" },
    { label: "融合层", value: "Core Chart", x: "50%", y: "91%" },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
        <VisualTitle
          eyebrow="Overview"
          title="A · 多系统汇流图"
          description="用户只输入出生信息，但系统会先校正时间与地点，再分别进入八字、五行、十神和紫微模型。"
        />
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)] lg:text-right">
          多个东方命理系统共同汇入一张 Core Chart，再连接 Today，让个人结构进入每日行动时机判断。
        </p>
      </div>

      <div className="relative min-h-[520px] overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] md:min-h-[590px]">
        <StructureRings />
        <div className="absolute left-7 top-7 z-20 hidden w-56 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:block">
          <p className="text-xs font-bold text-[var(--ds-color-action-default)]">原始出生信息</p>
          <p className="mt-2 text-sm font-bold">{chart.bazi.calendar.solarDate} · {calibration?.originalBirthTime ?? "时间未知"}</p>
          <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">{birthPlace}</p>
        </div>
        <div className="absolute right-7 top-7 z-20 hidden w-56 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:block">
          <p className="text-xs font-bold text-[var(--ds-color-action-default)]">时间与地点校正</p>
          <p className="mt-2 text-sm font-bold">真太阳时：{calibration?.trueSolarTime ?? "待校正"}</p>
          <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">{chart.bazi.calendar.timezone}</p>
        </div>
        <div className="absolute bottom-7 left-7 z-20 hidden w-56 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:block">
          <p className="text-xs font-bold text-[var(--ds-color-action-default)]">八字与十神</p>
          <p className="mt-2 text-sm font-bold">{getPillarLine(chart)}</p>
          <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">{chart.tenGods.dominantGods.slice(0, 3).join(" / ") || "十神结构"}</p>
        </div>
        <div className="absolute bottom-7 right-7 z-20 hidden w-56 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:block">
          <p className="text-xs font-bold text-[var(--ds-color-action-default)]">产品连接</p>
          <p className="mt-2 text-sm font-bold">Today / Action Timing</p>
          <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">从个人结构进入每日行动时机判断。</p>
        </div>
        <div className="absolute left-1/2 top-1/2 z-10 grid size-48 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">FateZen</p>
            <p className="mt-2 text-2xl font-bold text-[var(--ds-color-text-primary)]">Core Chart</p>
            <p className="mt-2 text-xs font-semibold text-[var(--ds-color-text-muted)]">{coreCode}</p>
          </div>
        </div>
        {nodes.map((node) => (
          <StructureNode key={node.label} {...node} />
        ))}
        <div className="absolute left-[18%] top-[48%] h-px w-[64%] rotate-[-18deg] bg-[var(--ds-color-border-default)]" />
        <div className="absolute left-[20%] top-[48%] h-px w-[60%] rotate-[21deg] bg-[var(--ds-color-border-default)]" />
      </div>
    </div>
  );
}

function BaziPillarChart({ chart }: { chart: NatalChart }) {
  const pillars = [
    { label: "年柱", role: "早期环境 / 外部背景", pillar: chart.bazi.pillars.year },
    { label: "月柱", role: "成长节奏 / 社会位置", pillar: chart.bazi.pillars.month },
    { label: "日柱", role: "核心自我 / 真实状态", pillar: chart.bazi.pillars.day, active: true },
    { label: "时柱", role: "未来表达 / 行动出口", pillar: chart.bazi.pillars.hour },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
        <VisualTitle
          eyebrow="BaZi System"
          title="B · 八字四柱命盘"
          description="八字用出生年月日时生成四组天干地支。它是东方命理的基础骨架，描述一个人的底层结构。"
        />
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)] lg:text-right">
          四柱不是四张资料卡，而是一张出生时空形成的命盘骨架：年、月、日、时分别落在不同人生层面。
        </p>
      </div>

      <div className="relative min-h-[590px] overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5 md:p-8">
        <div className="pointer-events-none absolute inset-x-8 top-[54%] hidden h-px bg-[var(--ds-color-border-default)] md:block" />
        <div className="absolute left-1/2 top-8 z-10 -translate-x-1/2 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] px-6 py-3 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">Day Master</p>
          <p className="text-2xl font-bold text-[var(--ds-color-text-primary)]">日主：{getDayMasterLabel(chart)}</p>
        </div>
        <div className="grid gap-4 pt-28 md:grid-cols-4">
          {pillars.map((item) => (
            <BaziColumn key={item.label} {...item} />
          ))}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <InfoCard label="月令" value={`${chart.bazi.season.monthBranch}月`} detail={`季节主气：${ELEMENT_LABELS[chart.bazi.season.monthCommandElement]}`} />
          <InfoCard label="日主强弱" value={strengthLabel(chart.bazi.dayMaster.strengthLevel)} detail="决定五行、十神与每日时机判断的基础权重。" />
        </div>
      </div>
    </div>
  );
}

function BaziColumn({ label, role, pillar, active = false }: { label: string; role: string; pillar: Pillar | null; active?: boolean }) {
  return (
    <div
      className={`relative grid min-h-[430px] content-between overflow-hidden rounded-[var(--ds-radius-xl)] border p-5 text-center ${
        active
          ? "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]"
          : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]"
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-[var(--ds-color-surface-default)]" />
      <div className="absolute left-1/2 top-[-18px] h-9 w-px -translate-x-1/2 bg-[color-mix(in_srgb,var(--ds-color-action-default)_var(--ds-opacity-surface-default),transparent)]" />
      <div className="pointer-events-none absolute inset-y-16 left-1/2 w-px -translate-x-1/2 bg-[var(--ds-color-border-default)]" />
      <div>
        <p className="mx-auto w-fit rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-3 py-1 text-xs font-bold text-[var(--ds-color-action-default)]">{label}</p>
        <div className="mx-auto mt-5 grid size-28 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]">
          <p className="fz-display-number text-5xl leading-none">{pillar ? `${pillar.stem}${pillar.branch}` : "未知"}</p>
        </div>
        <p className="mt-3 text-sm font-bold text-[var(--ds-color-text-muted)]">{role}</p>
      </div>
      <div className="grid gap-2 text-left text-sm">
        <PillarRow label="天干" value={pillar?.stem ?? "未知"} />
        <PillarRow label="地支" value={pillar?.branch ?? "未知"} />
        <PillarRow label="十神" value={pillar?.tenGod ?? "待定"} />
      </div>
    </div>
  );
}

function PillarRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-3 py-2">
      <span className="text-xs font-bold text-[var(--ds-color-action-default)]">{label}</span>
      <span className="font-bold text-[var(--ds-color-text-primary)]">{value}</span>
    </div>
  );
}

function FiveElementMatrix({ chart }: { chart: NatalChart }) {
  const max = Math.max(...Object.values(chart.fiveElements.scores), 1);
  const positions: Record<ElementKey, { x: string; y: string }> = {
    fire: { x: "50%", y: "12%" },
    wood: { x: "17%", y: "42%" },
    earth: { x: "50%", y: "51%" },
    metal: { x: "83%", y: "42%" },
    water: { x: "50%", y: "84%" },
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-center">
      <div className="relative min-h-[620px] overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]">
        <svg className="absolute inset-0 h-full w-full opacity-90" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <path d="M50 13 L84 42 L50 84 L16 42 Z" fill="none" stroke="var(--ds-color-action-default)" strokeWidth="0.35" />
          <path d="M50 13 C68 20 82 30 84 42 C70 58 68 74 50 84 C32 74 30 58 16 42 C18 30 32 20 50 13Z" fill="none" stroke="var(--ds-color-brand-signal)" strokeWidth="0.3" strokeDasharray="1 1.3" />
          <path d="M17 42 L83 42 M50 12 L50 84 M17 42 L50 84 M83 42 L50 84" stroke="var(--ds-color-border-default)" strokeWidth="0.22" />
          <path d="M17 42 C36 23 63 23 83 42 C67 56 64 69 50 84" fill="none" stroke="var(--ds-color-action-default)" strokeWidth="0.5" strokeLinecap="round" />
          <path d="M50 13 C34 32 34 56 50 84 M83 42 C62 50 39 50 17 42" fill="none" stroke="var(--ds-color-status-destructive-subtle)" strokeWidth="0.34" strokeDasharray="1 1.2" strokeLinecap="round" />
          <text x="50" y="8" textAnchor="middle" fill="var(--ds-color-action-default)" fontSize="3" fontWeight="700">火</text>
          <text x="10" y="43" textAnchor="middle" fill="var(--ds-color-action-default)" fontSize="3" fontWeight="700">木</text>
          <text x="90" y="43" textAnchor="middle" fill="var(--ds-color-action-default)" fontSize="3" fontWeight="700">金</text>
          <text x="50" y="92" textAnchor="middle" fill="var(--ds-color-action-default)" fontSize="3" fontWeight="700">水</text>
        </svg>
        <div className="absolute left-1/2 top-1/2 z-10 grid size-44 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ds-color-action-default)]">五行结论</p>
            <p className="mt-2 text-3xl font-bold">{labelElements(chart.fiveElements.dominant) || "平衡"}</p>
            <p className="mt-2 text-sm font-semibold text-[var(--ds-color-status-destructive)]">偏弱：{labelElements(chart.fiveElements.weak) || "无"}</p>
          </div>
        </div>
        {ELEMENT_KEYS.map((element) => {
          const score = chart.fiveElements.scores[element];
          const scale = 0.82 + (score / max) * 0.48;
          return (
            <div
              key={element}
              className="absolute z-20 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-[var(--ds-color-surface-default)] text-center"
              style={{
                left: positions[element].x,
                top: positions[element].y,
                width: `${100 * scale}px`,
                height: `${100 * scale}px`,
                borderColor: elementTone[element],
              }}
            >
              <div>
                <p className="text-lg font-bold" style={{ color: elementTone[element] }}>{ELEMENT_LABELS[element]}</p>
                <p className="fz-display-number mt-1 text-3xl leading-none">{score}</p>
                <p className="mt-1 text-[11px] text-[var(--ds-color-text-muted)]">{elementMeaning[element]}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid gap-4">
        <VisualTitle
          eyebrow="Five Elements"
          title="C · 五行能量阵"
          description="五行不是五个分数，而是一套能量关系。它说明你更依赖哪种能力，以及哪些能力需要被激发。"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoCard label="主导五行" value={labelElements(chart.fiveElements.dominant) || "无明显偏旺"} detail="当前命盘中最容易被调用的能力模式。" />
          <InfoCard label="偏弱五行" value={labelElements(chart.fiveElements.weak) || "无明显偏弱"} detail="需要通过行动习惯、环境和节奏补足。" />
        </div>
        <div className="grid gap-2 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 text-xs leading-5 text-[var(--ds-color-text-muted)]">
          <p><span className="font-bold text-[var(--ds-color-action-default)]">实线</span> 表示相生与流动关系，说明能力如何被带动。</p>
          <p><span className="font-bold text-[var(--ds-color-status-destructive)]">虚线</span> 表示相克与制衡关系，说明哪些状态容易互相消耗。</p>
        </div>
        <div className="grid gap-2 text-sm leading-6 text-[var(--ds-color-text-muted)]">
          {ELEMENT_KEYS.map((element) => (
            <p key={element}>
              <span className="font-bold" style={{ color: elementTone[element] }}>{ELEMENT_LABELS[element]}</span>
              ：{elementMeaning[element]}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

function TenGodGalaxy({ chart }: { chart: NatalChart }) {
  const values = Object.fromEntries(TEN_GODS.map((god) => [god, chart.tenGods.distribution[god] ?? 0])) as Record<string, number>;
  const max = Math.max(...Object.values(values), 1);
  const coreGods = chart.tenGods.dominantGods.length > 0 ? chart.tenGods.dominantGods.slice(0, 4) : ["偏印", "正官", "食神", "劫财"];
  const positions = [
    ["正官", "50%", "9%"],
    ["七杀", "76%", "18%"],
    ["正印", "88%", "43%"],
    ["偏印", "74%", "72%"],
    ["食神", "50%", "84%"],
    ["伤官", "25%", "72%"],
    ["正财", "12%", "43%"],
    ["偏财", "24%", "18%"],
    ["比肩", "38%", "30%"],
    ["劫财", "63%", "31%"],
  ] as const;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
      <div className="relative min-h-[620px] overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]">
        <svg className="absolute inset-0 h-full w-full opacity-80" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          {positions.map(([god, x, y]) => {
            const isCore = coreGods.includes(god);
            return (
              <line
                key={`${god}-line`}
                x1="50"
                y1="50"
                x2={Number.parseFloat(x)}
                y2={Number.parseFloat(y)}
                stroke={isCore ? "var(--ds-color-action-default)" : "var(--ds-color-border-default)"}
                strokeWidth={isCore ? "0.42" : "0.22"}
              />
            );
          })}
          <circle cx="50" cy="50" r="34" fill="none" stroke="var(--ds-color-border-default)" strokeWidth="0.32" strokeDasharray="1.2 1.4" />
          <circle cx="50" cy="50" r="22" fill="none" stroke="var(--ds-color-brand-signal)" strokeWidth="0.28" />
        </svg>
        <div className="absolute left-1/2 top-1/2 grid size-40 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ds-color-action-default)]">日主</p>
            <p className="fz-display-number mt-2 text-4xl leading-none">{chart.bazi.dayMaster.stem}</p>
            <p className="mt-2 text-xs font-bold text-[var(--ds-color-text-muted)]">行为驱动力中心</p>
          </div>
        </div>
        {positions.map(([god, x, y]) => {
          const value = values[god] ?? 0;
          const isCore = coreGods.includes(god);
          const size = 70 + (value / max) * 48 + (isCore ? 16 : 0);
          return (
            <div
              key={god}
              className={`absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-center transition ${
                isCore ? "bg-[var(--ds-color-surface-default)]" : "bg-[var(--ds-color-surface-default)] opacity-70"
              }`}
              style={{
                left: x,
                top: y,
                width: `${size}px`,
                height: `${size}px`,
                borderColor: isCore ? "var(--ds-color-action-default)" : "var(--ds-color-border-default)",
              }}
            >
              <div>
                <p className="text-sm font-bold text-[var(--ds-color-text-primary)]">{god}</p>
                <p className="mt-1 text-xs text-[var(--ds-color-text-muted)]">{Number(value).toFixed(value % 1 === 0 ? 0 : 1)}</p>
              </div>
            </div>
          );
        })}
        <div className="absolute inset-x-10 top-1/2 h-px bg-[var(--ds-color-border-default)]" />
        <div className="absolute inset-y-10 left-1/2 w-px bg-[var(--ds-color-border-default)]" />
      </div>
      <div className="grid gap-4">
        <VisualTitle
          eyebrow="Ten Gods"
          title="D · 十神人格星群"
          description="十神不是神明，而是东方命理中描述行为驱动力的系统。它解释一个人如何思考、行动、承担压力与获取资源。"
        />
        <InfoCard label="中心结论" value="思考 × 规则 × 表达 × 压力" detail={coreGods.join("、") || "结构分散"} />
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoCard label="偏印" value="深度思考" detail="理解复杂问题，保留独立判断。" />
          <InfoCard label="正官" value="规则意识" detail="责任感、边界感、秩序感。" />
          <InfoCard label="食神" value="创造输出" detail="表达、创造、持续输出。" />
          <InfoCard label="劫财" value="压力行动" detail="竞争意识、压力感、行动冲动。" />
        </div>
      </div>
    </div>
  );
}

function ZiweiStarMap({ chart }: { chart: NatalChart }) {
  const ziweiPalaces = chart.ziwei.palaces ?? [];
  const mingTriad = chart.ziwei.palaceGroups?.mingTriad ?? [];
  const palaceNames = ziweiPalaces.length > 0
    ? ziweiPalaces.map((palace) => palace.name)
    : ["命宫", "兄弟宫", "夫妻宫", "子女宫", "财帛宫", "疾厄宫", "迁移宫", "交友宫", "事业宫", "田宅宫", "福德宫", "父母宫"];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
      <div className="rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:p-6">
        <div className="grid min-h-[600px] grid-cols-4 grid-rows-4 overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]">
          {palaceGrid(palaceNames).map((palaceName, index) => {
            if (palaceName === "__center__") {
              return (
                <div key="ziwei-center" className="col-span-2 row-span-2 grid place-items-center border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--ds-color-action-default)]">Zi Wei</p>
                    <p className="mt-2 text-3xl font-bold">{chart.ziwei.mingGong} × {chart.ziwei.shenGong}</p>
                    <p className="mt-2 text-sm text-[var(--ds-color-text-muted)]">命宫 / 身宫</p>
                  </div>
                </div>
              );
            }
            const palace = ziweiPalaces.find((item) => item.name === palaceName);
            return <ZiweiPalaceCell key={`${palaceName}-${index}`} palaceName={palaceName} palace={palace} chart={chart} />;
          })}
        </div>
      </div>
      <div className="grid gap-4">
        <VisualTitle
          eyebrow="Zi Wei System"
          title="E · 紫微十二宫星图"
          description="紫微系统补充八字之外的人生结构，它更强调人生主线、行动方式与现实表现。"
        />
        <InfoCard label="命宫：人生主线" value={chart.ziwei.mingGong} detail="稳定、积累、资源管理、长期建设。" />
        <InfoCard label="身宫：现实行动方式" value={chart.ziwei.shenGong} detail="执行力、现实主义、结果导向、金钱意识。" />
        <InfoCard label="命宫三方" value={mingTriad.join("、") || "待定"} detail="观察长期主题和关键人生场域。" />
      </div>
    </div>
  );
}

function ZiweiPalaceCell({ palaceName, palace, chart }: { palaceName: string; palace?: ZiweiPalace; chart: NatalChart }) {
  const isMing = palace?.isMingGong || palaceName === chart.ziwei.mingGong;
  const isShen = palace?.isShenGong || palaceName === chart.ziwei.shenGong;

  return (
    <div
      className={`grid min-h-28 content-between border border-[var(--ds-color-border-default)] p-3 ${
        isMing || isShen ? "bg-[var(--ds-color-action-subtle)]" : "bg-[var(--ds-color-surface-default)]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold text-[var(--ds-color-text-primary)]">{palaceName}</p>
        <span className="rounded-full border border-[var(--ds-color-border-default)] px-2 py-0.5 text-[10px] font-bold text-[var(--ds-color-action-default)]">
          {isMing ? "命宫" : isShen ? "身宫" : palace?.earthlyBranch ?? "宫"}
        </span>
      </div>
      <p className="text-xs leading-5 text-[var(--ds-color-text-muted)]">{palace?.mainStars?.join("、") || "星曜待校准"}</p>
    </div>
  );
}

function FusionLayer({ chart, coreCode }: { chart: NatalChart; coreCode: string }) {
  const decision = buildDecisionInsight(chart);
  const sources = [
    { label: "八字系统", value: getDayMasterLabel(chart), detail: "底层结构、核心自我" },
    { label: "五行系统", value: `${labelElements(chart.fiveElements.dominant) || "平衡"} / ${labelElements(chart.fiveElements.weak) || "无明显偏弱"}`, detail: "观察、适应、行动激发" },
    { label: "十神系统", value: chart.tenGods.dominantGods.slice(0, 3).join("、") || "结构分散", detail: "思考、规则、表达、压力" },
    { label: "紫微系统", value: `${chart.ziwei.mingGong} / ${chart.ziwei.shenGong}`, detail: "积累、建设、执行、结果" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_0.92fr] lg:items-center">
      <div className="relative min-h-[640px] overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:p-8">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute left-1/2 top-1/2 size-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--ds-color-border-default)]" />
          <div className="absolute left-1/2 top-1/2 size-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--ds-color-action-default)]" />
          <div className="absolute left-[22%] right-[22%] top-1/2 h-px bg-[var(--ds-color-border-default)]" />
          <div className="absolute bottom-[22%] top-[22%] left-1/2 w-px bg-[var(--ds-color-border-default)]" />
        </div>
        <div className="absolute left-1/2 top-1/2 z-10 grid size-56 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[40px] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-center">
          <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--ds-color-action-default)]">FateZen Core Chart</p>
            <p className="mt-3 text-2xl font-bold">{coreCode}</p>
            <p className="mt-3 text-xs leading-5 text-[var(--ds-color-text-muted)]">
              {decision.cards.map((card) => card.value).join(" · ")}
            </p>
          </div>
        </div>
        <div className="relative z-20 grid h-full min-h-[540px] gap-4 md:grid-cols-2">
          <FusionSourceCard className="self-start justify-self-start" {...sources[0]} />
          <FusionSourceCard className="self-start justify-self-end" {...sources[1]} />
          <FusionSourceCard className="self-end justify-self-start" {...sources[2]} />
          <FusionSourceCard className="self-end justify-self-end" {...sources[3]} />
        </div>
        <div className="absolute inset-x-[10%] bottom-8 z-30 grid grid-cols-3 gap-3">
          {["Today", "Action Timing", "Current Cycle"].map((item) => (
            <div key={item} className="rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-3 py-2 text-center text-xs font-bold text-[var(--ds-color-action-default)]">
              {item}
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-4">
        <VisualTitle
          eyebrow="FateZen Fusion Layer"
          title="F · FateZen Core Chart 融合层"
          description="八字、五行、十神和紫微分别提供结构信息。FateZen 把它们融合为 Today 行动时机判断的计算基础。"
        />
        <InfoCard label="人生主题" value={decision.headline} detail={decision.summary} />
        <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-5 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          <p className="font-bold text-[var(--ds-color-action-default)]">FateZen 独有价值</p>
          <p className="mt-2">
            八字、五行、十神、紫微分别给出不同层面的结构。FateZen 的核心不是重复传统排盘，而是把它们融合成能连接 Today 行动时机判断的现代命盘。
          </p>
        </div>
      </div>
    </div>
  );
}

function FusionSourceCard({ label, value, detail, className = "" }: { label: string; value: string; detail: string; className?: string }) {
  return (
    <div className={`w-full max-w-[270px] rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5 ${className}`}>
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">{label}</p>
      <p className="mt-3 text-2xl font-bold leading-tight">{value}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--ds-color-text-muted)]">{detail}</p>
    </div>
  );
}

function SystemSeesPanel({ chart }: { chart: NatalChart }) {
  const insight = buildDecisionInsight(chart);
  return (
    <Surface className="relative overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="absolute inset-0 bg-[var(--ds-color-surface-default)]" />
      <div className="relative grid gap-8 p-6 md:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Decision Pattern</p>
          <h2 className="mt-2 text-3xl font-bold">你的底层决策模式</h2>
          <p className="mt-5 max-w-3xl text-xl font-semibold leading-10 text-[var(--ds-color-text-primary)] md:text-2xl">
            {insight.headline}
          </p>
          <p className="mt-4 text-sm leading-7 text-[var(--ds-color-text-muted)]">
            这一屏只解释一件事：你天然如何思考、如何做决定、面对压力时会怎么反应，以及为什么会重复某些选择。
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {insight.cards.map((card) => (
            <InfoCard key={card.label} {...card} />
          ))}
        </div>
      </div>
    </Surface>
  );
}

function TrustSentencesPanel({ chart }: { chart: NatalChart }) {
  const patterns = buildRecurringPatterns(chart);

  return (
    <Surface className="overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-6 md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Repeat Patterns</p>
        <h2 className="mt-2 text-3xl font-bold">你最容易重复的三个模式</h2>
        <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          这里不讲金句，只讲你最容易反复出现的行为模式，以及应该怎么调整。
        </p>
      </div>
      <div className="grid gap-0 md:grid-cols-3">
        {patterns.map((pattern, index) => (
          <div key={pattern.mode} className="min-h-72 border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-6 md:border-b-0 md:border-r md:p-8 last:md:border-r-0">
            <p className="fz-display-number text-5xl text-[var(--ds-color-action-default)]">0{index + 1}</p>
            <div className="mt-5 grid gap-4">
              <PatternLine label="模式" text={pattern.mode} />
              <PatternLine label="风险" text={pattern.risk} />
              <PatternLine label="建议" text={pattern.advice} />
            </div>
          </div>
        ))}
      </div>
    </Surface>
  );
}

function PatternLine({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-xs font-bold text-[var(--ds-color-action-default)]">{label}</p>
      <p className="mt-1 text-base font-semibold leading-7 text-[var(--ds-color-text-primary)]">{text}</p>
    </div>
  );
}

function MirrorMomentPanel({ chart, coreCode }: { chart: NatalChart; coreCode: string }) {
  const pattern = buildSelectionPatternInsight(chart);

  return (
    <Surface className="relative overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="absolute inset-0 bg-[var(--ds-color-surface-default)]" />
      <div className="relative grid gap-8 p-7 md:p-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Choice Pattern</p>
          <h2 className="mt-3 text-4xl font-bold leading-tight text-[var(--ds-color-text-primary)] md:text-5xl">你的选择模式</h2>
          <p className="mt-6 text-2xl font-semibold leading-10 text-[var(--ds-color-text-primary)] md:text-3xl">
            {pattern.headline}
          </p>
          <div className="mt-5 grid gap-3 text-base leading-8 text-[var(--ds-color-text-muted)]">
            {pattern.why.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          {pattern.sections.map((section) => (
            <div key={section.label} className="rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">{section.label}</p>
              <p className="mt-3 text-base font-semibold leading-7 text-[var(--ds-color-text-primary)]">{section.text}</p>
            </div>
          ))}
        </div>

        <div className="rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-5 text-sm leading-7 text-[var(--ds-color-text-muted)] lg:col-span-2">
          <p className="font-bold text-[var(--ds-color-action-default)]">这些特征来自：{coreCode}</p>
          <p className="mt-1">八字、五行、十神与紫微的融合判断。</p>
        </div>
      </div>
    </Surface>
  );
}

function LifeInsightPanel({ chart }: { chart: NatalChart }) {
  const sections = buildLifeInsightSections(chart);

  return (
    <Surface className="overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-6 md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Useful Reading</p>
        <h2 className="mt-2 text-3xl font-bold text-[var(--ds-color-text-primary)]">命盘给你的行动提醒</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--ds-color-text-muted)]">
          这里不讲术语，只把命盘翻译成可以调整的行为提醒。
        </p>
      </div>

      <div className="grid gap-3 p-4 md:grid-cols-2 md:p-5 xl:grid-cols-4">
        {sections.map((section, index) => (
          <div
            key={section.title}
            className={`grid gap-4 rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5 ${
              index === 0 ? "md:col-span-2 xl:col-span-2" : ""
            }`}
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">0{index + 1}</p>
              <h3 className="mt-2 text-xl font-bold leading-7 text-[var(--ds-color-text-primary)]">{section.title}</h3>
            </div>
            <div className="grid gap-3">
              <InsightActionLine label="现象" text={section.phenomenon} />
              <InsightActionLine label="风险" text={section.risk} />
              <InsightActionLine label="建议" text={section.advice} />
            </div>
            <p className="mt-auto rounded-[var(--ds-radius-md)] bg-[var(--ds-color-action-subtle)] px-4 py-3 text-xs font-bold leading-5 text-[var(--ds-color-action-default)]">
              {section.source}
            </p>
          </div>
        ))}
      </div>
    </Surface>
  );
}

function InsightActionLine({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-[var(--ds-radius-md)] bg-[var(--ds-color-action-subtle)] px-4 py-3">
      <p className="text-xs font-bold text-[var(--ds-color-action-default)]">{label}</p>
      <p className="mt-1 text-sm leading-6 text-[var(--ds-color-text-muted)]">{text}</p>
    </div>
  );
}

function LongCyclePanel({ chart }: { chart: NatalChart }) {
  const currentLuck = chart.timingBase.currentLuckCycle;
  const luckCycles = chart.timingBase.luckCycles;
  const annualFlows = chart.timingBase.annualFlows;

  return (
    <Surface className="overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-6 md:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Long-Term Timing</p>
          <h2 className="mt-2 text-3xl font-bold text-[var(--ds-color-text-primary)]">大运与流年时间轴</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--ds-color-text-muted)]">
            命盘页展示长期周期：大运看十年阶段，流年看年度主题。流月和流日变化快，放在 Today 里解释。
          </p>
        </div>
      </div>

      <div className="p-4 md:p-5">
        <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">Luck Cycles</p>
                <h3 className="mt-1 text-xl font-bold text-[var(--ds-color-text-primary)]">大运时间轴</h3>
              </div>
              <p className="text-xs font-semibold leading-5 text-[var(--ds-color-text-muted)]">十年左右一个阶段</p>
            </div>
            <div className="mt-4 grid gap-2">
              {luckCycles.map((cycle) => (
                <LuckCycleRow
                  key={`${cycle.startAge}-${cycle.endAge}-${cycle.stem}${cycle.branch}`}
                  cycle={cycle}
                  isCurrent={isCurrentLuckCycle(cycle, currentLuck)}
                />
              ))}
            </div>
          </div>

          <div className="rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">Annual Flow</p>
                <h3 className="mt-1 text-xl font-bold text-[var(--ds-color-text-primary)]">流年时间轴</h3>
              </div>
              <p className="text-xs font-semibold leading-5 text-[var(--ds-color-text-muted)]">从今年起连续 30 年</p>
            </div>
            <div
              aria-label="未来三十年流年时间轴"
              className="mt-4 grid max-h-[520px] gap-2 overflow-y-auto pr-1"
              role="region"
              tabIndex={0}
            >
              {annualFlows.map((flow) => (
                <AnnualFlowRow key={`${flow.year}-${flow.pillar}`} flow={flow} isCurrent={flow.year === chart.timingBase.currentYear.year} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </Surface>
  );
}

function LuckCycleRow({
  cycle,
  isCurrent,
}: {
  cycle: NatalChart["timingBase"]["luckCycles"][number];
  isCurrent: boolean;
}) {
  return (
    <div
      className={`grid gap-3 rounded-[var(--ds-radius-lg)] border px-4 py-3 sm:grid-cols-[104px_88px_1fr] sm:items-center ${
        isCurrent
          ? "border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)]"
          : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]"
      }`}
    >
      <div>
        <p className="text-xs font-bold text-[var(--ds-color-action-default)]">{cycle.startAge}-{cycle.endAge}岁</p>
        <p className="mt-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">{formatCycleYears(cycle.startYear, cycle.endYear)}</p>
      </div>
      <div>
        <p className="text-lg font-bold leading-6 text-[var(--ds-color-text-primary)]">{cycle.stem}{cycle.branch}</p>
        <p className="mt-1 text-xs font-semibold text-[var(--ds-color-action-default)]">{cycle.tenGod}</p>
      </div>
      <p className="text-xs leading-6 text-[var(--ds-color-text-muted)]">{longCycleCopy(cycle.tenGod, cycle.elementRelation)}</p>
    </div>
  );
}

function AnnualFlowRow({
  flow,
  isCurrent,
}: {
  flow: NatalChart["timingBase"]["annualFlows"][number];
  isCurrent: boolean;
}) {
  return (
    <div
      className={`grid gap-3 rounded-[var(--ds-radius-lg)] border px-4 py-3 sm:grid-cols-[82px_88px_1fr] sm:items-center ${
        isCurrent
          ? "border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)]"
          : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)]"
      }`}
    >
      <div>
        <p className="text-base font-bold leading-6 text-[var(--ds-color-text-primary)]">{flow.year}</p>
        <p className="mt-1 text-xs font-semibold text-[var(--ds-color-action-default)]">{isCurrent ? "当前流年" : "流年"}</p>
      </div>
      <div>
        <p className="text-lg font-bold leading-6 text-[var(--ds-color-text-primary)]">{flow.pillar}</p>
        <p className="mt-1 text-xs font-semibold text-[var(--ds-color-action-default)]">{flow.tenGod}</p>
      </div>
      <p className="text-xs leading-6 text-[var(--ds-color-text-muted)]">{flow.theme}</p>
    </div>
  );
}

function isCurrentLuckCycle(
  cycle: NatalChart["timingBase"]["luckCycles"][number],
  currentLuck: NatalChart["timingBase"]["currentLuckCycle"],
) {
  if (!currentLuck) return false;
  return (
    cycle.startAge === currentLuck.startAge &&
    cycle.endAge === currentLuck.endAge &&
    cycle.startYear === currentLuck.startYear &&
    cycle.endYear === currentLuck.endYear
  );
}

function formatCycleYears(startYear: number | null, endYear: number | null) {
  if (startYear === null || endYear === null) return "年份待校准";
  return `${startYear}-${endYear}`;
}

function DayMasterIdentityPanel({ chart }: { chart: NatalChart }) {
  const story = dayMasterStory(chart);
  const dayMaster = getDayMasterLabel(chart);

  return (
    <Surface className="relative overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="absolute inset-0 bg-[var(--ds-color-surface-default)]" />
      <div className="relative grid gap-8 p-6 md:p-8 lg:grid-cols-[0.76fr_1.24fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Day Master</p>
          <h2 className="mt-2 text-3xl font-bold text-[var(--ds-color-text-primary)]">为什么你会这样思考？</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--ds-color-text-muted)]">
            {dayMaster}只是依据，真正重要的是它解释了你为什么会形成这些反复出现的判断习惯。
          </p>
        </div>
        <div className="grid gap-5 rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-6 md:grid-cols-[220px_1fr] md:items-center">
          <div className="grid aspect-square place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-center">
            <div>
              <p className="fz-display-number text-7xl leading-none text-[var(--ds-color-action-default)] md:text-8xl">{chart.bazi.dayMaster.stem}</p>
              <p className="mt-3 text-sm font-bold text-[var(--ds-color-action-default)]">{ELEMENT_LABELS[chart.bazi.dayMaster.element]}日主</p>
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold leading-9 text-[var(--ds-color-text-primary)]">{story.title}</p>
            <div className="mt-4 grid gap-4 text-sm leading-7 text-[var(--ds-color-text-muted)]">
              <p>{story.origin}</p>
              <p>{story.traits}</p>
              <p>{story.behavior}</p>
            </div>
            <div className="mt-5 grid gap-2 text-sm leading-6 text-[var(--ds-color-text-muted)] sm:grid-cols-4">
              {story.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-[var(--ds-color-action-subtle)] px-3 py-2 text-center font-bold text-[var(--ds-color-action-default)]">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Surface>
  );
}

function TodayBridgePanel() {
  return (
    <Surface className="grid min-h-72 place-items-center text-center" elevation="overlay" tone="base">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.32em] text-[var(--ds-color-action-default)]">Next Step</p>
        <h2 className="mx-auto mt-4 max-w-4xl text-4xl font-bold leading-tight md:text-5xl">
          如果命盘描述的是你
          <br />
          Today描述的就是今天
        </h2>
        <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-[var(--ds-color-text-muted)]">
          命盘解释你是谁，Today 帮你判断今天怎么做。同一个决定，在不同时间做，结果可能完全不同。
        </p>
        <Link
          href="/daily"
          className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-7 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
        >
          查看今日建议
        </Link>
      </div>
    </Surface>
  );
}

function VisualTitle({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--ds-color-action-default)]">{eyebrow}</p>
      <h3 className="mt-2 text-2xl font-bold text-[var(--ds-color-text-primary)]">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">{description}</p>
    </div>
  );
}

function InfoCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
      <p className="text-xs font-bold text-[var(--ds-color-action-default)]">{label}</p>
      <p className="mt-2 text-lg font-bold leading-6 text-[var(--ds-color-text-primary)]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">{detail}</p>
    </div>
  );
}

function StructureRings() {
  return (
    <>
      {[74, 58, 42, 26].map((size) => (
        <div
          key={size}
          className="absolute left-1/2 top-1/2 rounded-full border border-[var(--ds-color-border-default)]"
          style={{ width: `${size}%`, height: `${size}%`, transform: "translate(-50%, -50%)" }}
        />
      ))}
      <div className="absolute left-1/2 top-1/2 h-[64%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[color-mix(in_srgb,var(--ds-color-brand-signal)_var(--ds-opacity-surface-default),transparent)]" />
    </>
  );
}

function StructureNode({ label, value, x, y }: { label: string; value: string; x: string; y: string }) {
  return (
    <div
      className="absolute z-20 max-w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-2 py-2 text-center sm:max-w-36 sm:px-4 sm:py-3"
      style={{ left: x, top: y }}
    >
      <p className="text-[10px] font-bold text-[var(--ds-color-action-default)] sm:text-xs">{label}</p>
      <p className="mt-1 truncate text-[10px] text-[var(--ds-color-text-muted)] sm:text-xs">{value}</p>
    </div>
  );
}

function palaceGrid(names: string[]) {
  const defaults = ["命宫", "兄弟宫", "夫妻宫", "子女宫", "财帛宫", "疾厄宫", "迁移宫", "交友宫", "事业宫", "田宅宫", "福德宫", "父母宫"];
  const list = names.length >= 12 ? names.slice(0, 12) : defaults;
  return [
    list[0],
    list[1],
    list[2],
    list[3],
    list[11],
    "__center__",
    list[4],
    list[10],
    list[5],
    list[9],
    list[8],
    list[7],
    list[6],
  ];
}

function labelElements(elements: string[]) {
  return elements.map((element) => ELEMENT_LABELS[element as ElementKey]).filter(Boolean).join("、");
}

function pillarText(pillar: Pillar | null) {
  return pillar ? `${pillar.stem}${pillar.branch}` : "待定";
}

function getPillarLine(chart: NatalChart) {
  const pillars = chart.bazi.pillars;
  return [pillars.year, pillars.month, pillars.day, pillars.hour].map(pillarText).join(" / ");
}

function getPillarStemLine(chart: NatalChart) {
  const pillars = chart.bazi.pillars;
  const hour = pillars.hour ? `${pillars.hour.stem}时` : "未知时";
  return `${pillars.year.stem}年 / ${pillars.month.stem}月 / ${pillars.day.stem}日 / ${hour}`;
}

function getDayMasterLabel(chart: NatalChart) {
  return `${chart.bazi.dayMaster.stem}${ELEMENT_LABELS[chart.bazi.dayMaster.element]}`;
}

function getMingGongLabel(chart: NatalChart) {
  return getZiweiPalaceIdentity(chart, "ming");
}

function getShenGongLabel(chart: NatalChart) {
  return getZiweiPalaceIdentity(chart, "shen");
}

function getZiweiPalaceIdentity(chart: NatalChart, type: "ming" | "shen") {
  const palace = chart.ziwei.palaces.find((item) =>
    type === "ming" ? item.isMingGong || item.name === chart.ziwei.mingGong : item.isShenGong || item.name === chart.ziwei.shenGong,
  );
  return palace?.mainStars?.[0] ?? (type === "ming" ? chart.ziwei.mingGong : chart.ziwei.shenGong);
}

function getCoreCode(chart: NatalChart) {
  return `${getDayMasterLabel(chart)} × ${getMingGongLabel(chart)} × ${getShenGongLabel(chart)}`;
}

function compactBirthPlace(place: string) {
  const city = place.split(/[，,]/)[0]?.split("/")[0]?.trim();
  const hasChina = place.includes("中国") || place.toLowerCase().includes("china");
  return `${city || place}${hasChina ? "，中国" : ""}`;
}

function formatLatitude(latitude: number | null) {
  if (latitude === null) {
    return "纬度未记录";
  }
  const direction = latitude >= 0 ? "北纬" : "南纬";
  return `${direction} ${Math.abs(latitude).toFixed(2)}°`;
}

function longCycleCopy(tenGod: string, relation: string) {
  if (tenGod.includes("印")) return "这个阶段更适合补充能力、建立认知系统，把经验沉淀成长期资产。";
  if (tenGod.includes("官") || tenGod.includes("杀")) return "这个阶段更容易遇到责任、规则和外部压力，重点是建立秩序，而不是硬扛。";
  if (tenGod.includes("财")) return "这个阶段更容易被现实资源和收益牵动，适合把判断落到可持续的财务与资源安排上。";
  if (tenGod.includes("食") || tenGod.includes("伤")) return "这个阶段更适合表达、输出和建立影响力，但需要避免因为急于证明自己而失衡。";
  if (tenGod.includes("比") || tenGod.includes("劫")) return "这个阶段更强调自我、竞争和独立判断，适合建立自己的边界与节奏。";
  return `这个阶段与本命结构形成“${relation}”关系，重点是观察长期重心如何变化。`;
}

function dayMasterStory(chart: NatalChart) {
  const stories: Record<ElementKey, { title: string; origin: string; traits: string; behavior: string; tags: string[] }> = {
    wood: {
      title: "你会反复确认方向是否值得长期生长。",
      origin: "你重视的不是眼前热闹，而是这件事有没有持续发展的空间。",
      traits: "所以你做决定前，往往会先看方向、关系和长期收益是否一致。",
      behavior: "你的优势不是一开始就冲得最快，而是能把一个值得的方向持续养出来。",
      tags: ["成长感", "方向感", "学习力", "持续力"],
    },
    fire: {
      title: "你需要确认自己为什么要发光。",
      origin: "你并不是只靠情绪行动，而是需要表达有回应、行动有意义。",
      traits: "所以你会在意场域、节奏和别人是否真的接住你的表达。",
      behavior: "你的优势不是一直热情，而是在合适的舞台上把判断和感染力释放出来。",
      tags: ["表达力", "热情感", "节奏感", "感染力"],
    },
    earth: {
      title: "你会先确认这件事值不值得承担。",
      origin: "你不是没有行动力，而是不想把自己交给一个不稳定的方向。",
      traits: "所以你会反复评估责任、风险、投入和长期可持续性。",
      behavior: "你的优势不是速度，而是把确定的事情长期承载下来。",
      tags: ["稳定感", "承载力", "判断力", "责任感"],
    },
    metal: {
      title: "你会先确认边界、标准和可信度。",
      origin: "你不是故意慢，也不是不愿投入，而是不想把自己交给一个混乱的方向。",
      traits: "所以你会反复评估风险，确认对方是否可靠，确认事情是否值得。",
      behavior: "你的优势不是速度，而是判断质量。当标准建立以后，你会比大多数人更稳定。",
      tags: ["边界感", "判断力", "秩序感", "品质感"],
    },
    water: {
      title: "你会先观察变化，再决定何时进入。",
      origin: "你并不是没有主见，而是需要更多信息来判断时机是否成熟。",
      traits: "所以你经常会先看环境、看趋势、看对方真实意图，再决定行动方式。",
      behavior: "你的优势不是抢先，而是在看清流向之后，用更顺势的方式进入。",
      tags: ["观察力", "适应力", "判断力", "时机感"],
    },
  };
  return stories[chart.bazi.dayMaster.element];
}

function strengthLabel(strength: NatalChart["bazi"]["dayMaster"]["strengthLevel"]) {
  const labels = {
    weak: "偏弱",
    balanced: "平衡",
    strong: "偏强",
  };
  return labels[strength];
}

"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TimingWindowMark } from "@/components/ui/timing-window-mark";
import { PageShell } from "@/components/ui/page-shell";
import { Surface } from "@/components/ui/surface";
import type { AccountDailyReading } from "@/lib/readings/types";

type DailyPayload =
  | {
      ok: true;
      data: {
        reading: AccountDailyReading;
      };
    }
  | { ok: false; error: { code: string; message: string } };

const DailyReadingPanel = dynamic(
  () => import("@/components/daily/daily-reading-panel").then((module) => module.DailyReadingPanel),
  {
    loading: () => <DailyLoadingShell description="正在打开今日详情和行动建议模块。" />,
  },
);

export function DailyPageClient() {
  const [reading, setReading] = useState<AccountDailyReading | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDaily(date?: string) {
      if (isLocalDemoMode()) {
        const demoDate = date ?? "2026-06-11";
        const demoReading = buildDemoDailyReading(demoDate);
        if (!active) return;
        setReading(demoReading);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      const response = await fetch("/api/readings/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(date ? { date } : {}),
      });
      const payload = (await response.json()) as DailyPayload;

      if (!active) return;

      if (payload.ok) {
        setReading(payload.data.reading);
        setLoading(false);
        return;
      }

      setError(payload.error);
      setLoading(false);
    }

    void loadDaily().catch((loadError) => {
      if (!active) return;
      setError({
        code: "CLIENT_ERROR",
        message: loadError instanceof Error ? loadError.message : "Today 判断生成失败",
      });
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <DailyLoadingShell description="系统正在读取你的基础命盘、今日节律和当前日期结构。" />;
  }

  if (reading) {
    return <DailyReadingPanel reading={reading} />;
  }

  if (error?.code === "UNAUTHORIZED") {
    return <PublicDailyPreview />;
  }

  const action = getAction(error?.code);

  return (
    <PageShell
      eyebrow="今日信号"
      title="暂时无法生成 Today 判断"
      description={error?.message ?? "请稍后重试。"}
      aside={<TimingWindowMark marker="今" subtitle="今日 · 节律 · 行动" sizeClassName="h-56 w-72" />}
      primaryAction={
        <Link
          href={action.href}
          className="inline-flex min-h-12 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
        >
          {action.label}
        </Link>
      }
    >
      <Surface className="grid gap-3" elevation="overlay" tone="base">
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">生成前置条件</p>
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
          Today 需要账号、出生档案和基础命盘共同完成。处理完成后，系统会展示今日总信号、行动姿态、风险提醒和判断依据。
        </p>
      </Surface>
    </PageShell>
  );
}

function DailyLoadingShell({ description }: { description: string }) {
  return (
    <PageShell
      eyebrow="今日信号"
      title="正在生成 Today 判断"
      description={description}
      aside={<TimingWindowMark marker="今" subtitle="今日 · 节律 · 行动" sizeClassName="h-56 w-72" />}
    >
      <Surface elevation="overlay" tone="base">
        <div className="h-2 overflow-hidden bg-[var(--ds-color-action-subtle)]">
          <div className="h-full w-1/2 animate-pulse bg-[var(--ds-color-action-default)]" />
        </div>
      </Surface>
    </PageShell>
  );
}

function PublicDailyPreview() {
  return (
    <PageShell
      eyebrow="今日预览"
      title="今日预览"
      description="当前页面暂未读取到可用于生成个人 Today 简报的完整账号状态，因此先展示产品预览。"
      aside={<TimingWindowMark marker="示" subtitle="公开 · 示例 · 非个人结果" sizeClassName="h-56 w-72" />}
      primaryAction={
        <Link
          href="/register"
          className="inline-flex min-h-12 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
        >
          注册并建立命理档案
        </Link>
      }
      secondaryAction={
        <Link
          href="/login?next=/daily"
          className="inline-flex min-h-12 items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:border-[var(--ds-color-action-default)]"
        >
          已有账号登录
        </Link>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_0.72fr]">
        <Surface className="grid gap-5" elevation="overlay" tone="base">
          <div className="grid gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)]">Today / Preview</p>
            <h2 className="text-3xl font-black tracking-[-0.04em] text-[var(--ds-color-text-primary)]">登录后生成你的个人判断</h2>
          </div>
          <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
            今日公开预览只说明产品结构：主题、宜忌、行动建议、时间窗口和可分享长图。这里不读取你的账号，也不会生成个人命盘结论。
          </p>
          <div className="grid border border-[var(--ds-color-border-default)] sm:grid-cols-4">
            {["推进", "观察", "调整", "适度收敛"].map((status) => (
              <div key={status} className="border-b border-[var(--ds-color-border-default)] p-4 text-center text-xs font-black last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
                {status}
              </div>
            ))}
          </div>
        </Surface>
        <Surface className="grid content-center gap-4" elevation="overlay" tone="base">
          <h2 className="text-2xl font-bold text-[var(--ds-color-text-primary)]">生成你的个人今日简报</h2>
          <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
            如果你已经登录但仍看到这里，请进入账号页确认出生档案和基础命盘是否完整，再回到 Today 生成个人结果。V1 完全免费，并提供有限历史记录。
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-5 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
            >
              进入账号检查状态
            </Link>
            <Link
              href="/login?next=/daily"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-5 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:border-[var(--ds-color-action-default)]"
            >
              重新登录
            </Link>
          </div>
        </Surface>
      </div>
    </PageShell>
  );
}

function getAction(code?: string) {
  if (code === "UNAUTHORIZED") return { href: "/login", label: "去登录" };
  if (code === "BIRTH_PROFILE_REQUIRED") return { href: "/account/setup", label: "填写出生信息" };
  if (code === "BIRTH_PLACE_REVIEW_REQUIRED") return { href: "/account/setup", label: "重新确认出生城市" };
  if (code === "NATAL_CHART_REQUIRED") return { href: "/chart", label: "生成基础命盘" };
  return { href: "/account", label: "返回账号中心" };
}

function isLocalDemoMode() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  const isLocalHost = host === "localhost" || host === "127.0.0.1" || host === "::1";
  return isLocalHost && new URLSearchParams(window.location.search).get("demo") === "1";
}

function buildDemoDailyReading(date: string, score = 84): AccountDailyReading {
  return {
    id: `demo-${date}`,
    readingDate: date,
    accessLevel: "full",
    generationSource: "local_demo",
    engineVersion: "demo_today_decision_brief_v1",
    preview: {
      date,
      keyword: "开局",
      oneLine: "今天适合稳步推进已经准备好的事项，把边界、责任和交付标准先确认清楚。",
      shortAdvice: "推进已准备事项，先确认边界和交付标准。",
      riskHint: "避免因为焦虑临时改变方向。",
      unlockPrompt: "Demo 已展示完整 Today 页面结构。",
      previewDimension: {
        key: "career",
        title: "事业",
        status: "偏稳",
        signal: 86,
        summary: "适合推进边界明确的任务。",
        suggestion: "先确认优先级，再推进一个可检查结果。",
        risk: "容易被临时需求打乱节奏。",
        suitableActions: ["确认优先级", "收尾任务", "整理计划"],
      },
      timing: {
        solarDate: date,
        lunarDate: "五月廿六",
        yearPillar: "丙午",
        monthPillar: "甲午",
        dayPillar: "癸丑",
        yearTenGod: "食神",
        monthTenGod: "正印",
        dayTenGod: "七杀",
        yearRelationToDayMaster: "表达与外部机会",
        monthRelationToDayMaster: "资源与学习",
        dayRelationToDayMaster: "压力与边界",
        annualTheme: "收束旧线，明确责任",
        currentLuckCycle: {
          pillar: "戊寅",
          ageRange: "28-37",
          tenGod: "正官",
          elementRelation: "规则与承担",
        },
        timingSummary: "流日压力较强，适合把任务边界说清楚再推进。",
      },
    },
    full: {
      date,
      theme: "开局",
      keyword: "守界",
      signal: {
        strength: score,
        label: "中偏强",
        confidence: 82,
        confidenceReasons: ["出生地经纬度和时区完整", "流日十神与原局关系清晰", "五行补泄方向稳定"],
      },
      action: {
        firstAction: "把一个拖延中的事项拆成可确认的下一步，并在今天完成确认。",
        avoidAction: "不要因为外部压力临时改变已经定好的方向。",
        decisionTempo: "稳推",
        communicationStyle: "先确认，再表达。先问清条件，再给出承诺。",
      },
      dimensions: [
        {
          key: "career",
          title: "事业",
          status: "偏稳",
          signal: 86,
          summary: "适合推进边界明确、责任清楚的任务。",
          suggestion: "确认优先级，收束一个可交付结果。",
          risk: "临时需求容易打乱节奏。",
          suitableActions: ["确认优先级", "收尾任务", "整理计划"],
        },
        {
          key: "wealth",
          title: "财务与资源",
          status: "偏压",
          signal: 74,
          summary: "适合检查现金流和既有计划。",
          suggestion: "检查账目，暂缓大额支出。",
          risk: "不适合冲动投资或临时消费。",
          suitableActions: ["检查账目", "暂缓支出", "核对预算"],
        },
        {
          key: "relationship",
          title: "关系",
          status: "偏稳",
          signal: 76,
          summary: "适合温和、清晰地沟通边界。",
          suggestion: "先确认对方真实诉求，再表达立场。",
          risk: "不要急于证明自己。",
          suitableActions: ["确认边界", "倾听", "修复误会"],
        },
        {
          key: "self",
          title: "自我",
          status: "需收束",
          signal: 72,
          summary: "适合减少消耗，保持节奏。",
          suggestion: "安排固定休息和整理时间。",
          risk: "容易急躁、分心和内耗。",
          suitableActions: ["休息", "整理", "整理环境"],
        },
      ],
      yiJi: {
        suitable: ["确认任务边界", "整理计划", "完成收尾", "推进已有合作"],
        avoid: ["临时改方向", "情绪化承诺", "冲动消费", "同时开启太多新线"],
      },
      structuredBasis: {
        dayMaster: "甲木",
        natalElementProfile: { 木: 86, 火: 43, 土: 62, 金: 71, 水: 55 },
        luckCycle: "戊寅",
        annualPillar: "丙午",
        monthlyPillar: "甲午",
        dailyPillar: "癸丑",
        dailyTenGod: "七杀",
        elementAdjustment: ["木气可用，适合推进和规划", "火相偏躁，避免急促表达", "金气成压，适合明确规则和责任"],
        ziweiReferences: ["事业宫权重偏高", "迁移与合作事项需看边界", "命迁线提示先确认再推进"],
        explanation: "流日形成外部压力，适合处理规则、边界和责任相关事项。火相偏强时容易急躁，所以策略是稳推。",
      },
      historyAccess: {
        canSelectDate: true,
        selectedDate: date,
        minSelectableDate: "2026-05-12",
        maxSelectableDate: "2026-06-11",
        pastLookbackDays: 30,
        futureLookaheadDays: 0,
        dateMode: date < "2026-06-11" ? "past" : "today",
      },
      shareCard: {
        title: "FateZen AI 今日决策简报",
        subtitle: "Daily Decision Brief",
        template: "jade_mist_v1",
        privacyLevel: "safe_public",
        includedSections: ["Timing Score", "今日主题", "第一行动", "避免动作", "宜忌"],
      },
      lockedSections: [],
      generatedAt: "2026-06-11T08:00:00.000Z",
      overall: {
        score,
        summary: "今天更适合处理边界清晰、责任明确、结果可确认的任务。不适合临时开启高风险新决策。",
        energyPattern: "木气可用，金气成压，火相需收束。",
      },
      career: {
        score: 86,
        reading: "事业适合推进明确事项，尤其是已经准备过、能确认交付标准的任务。",
        bestAction: "确认优先级，推进一个可检查结果。",
        avoidAction: "不要被临时需求牵着走。",
      },
      love: {
        score: 76,
        reading: "关系适合温和表达边界。",
        bestAction: "先听清楚对方诉求，再表达立场。",
        avoidAction: "不要急于证明自己。",
      },
      wealth: {
        score: 74,
        reading: "财务与资源适合检查现金流。",
        bestAction: "检查账目，暂缓大额支出。",
        avoidAction: "避免冲动投资。",
      },
      self: {
        score: 72,
        reading: "自我状态需要收束节奏。",
        bestAction: "安排固定整理和休息。",
        avoidAction: "避免过度消耗。",
      },
      do: ["确认任务边界", "推进已有计划", "整理资料"],
      avoid: ["临时改方向", "冲动承诺", "情绪化沟通"],
      luckyColor: "玉绿色",
      riskReminder: "火相偏强时容易急躁，今日关键是先确认事实，再决定是否推进。",
      decisionMode: {
        posture: "advance",
        reason: "日主可承接流日压力，但需要用规则和边界约束动作幅度。",
      },
      calibrationHints: [],
      basis: [
        { label: "八字流日", content: "流日癸丑落在七杀结构，适合处理规则、责任、边界相关事项。" },
        { label: "五行状态", content: "木气可用，金气成压，火相偏躁，所以宜稳推、忌冲动。" },
        { label: "紫微参考", content: "事业与迁移相关宫位提示先确认合作边界，再推进执行。" },
      ],
      glossaryTerms: [
        { term: "七杀", value: "外部压力", shortExplanation: "代表规则、压力、责任和需要被处理的边界。", source: "bazi" },
        { term: "五行补泄", value: "木火土金水", shortExplanation: "判断当天更适合增强、收束还是转化某类行动。", source: "five_elements" },
        { term: "真太阳时", value: "出生地校正", shortExplanation: "用出生地经纬度修正时辰边界，提高命盘置信度。", source: "solar_time" },
      ],
      timing: {
        solarDate: date,
        lunarDate: "五月廿六",
        yearPillar: "丙午",
        monthPillar: "甲午",
        dayPillar: "癸丑",
        yearTenGod: "食神",
        monthTenGod: "正印",
        dayTenGod: "七杀",
        yearRelationToDayMaster: "表达与机会",
        monthRelationToDayMaster: "资源与学习",
        dayRelationToDayMaster: "压力与责任",
        annualTheme: "收束旧线，明确责任",
        currentLuckCycle: {
          pillar: "戊寅",
          ageRange: "28-37",
          tenGod: "正官",
          elementRelation: "规则与承担",
        },
        timingSummary: "流日压力较强，适合把任务边界说清楚再推进。",
      },
    },
  };
}

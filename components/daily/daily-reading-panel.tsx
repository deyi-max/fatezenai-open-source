import Link from "next/link";
import { DailyShareCard } from "@/components/daily/daily-share-card";
import { SiteFooter } from "@/components/navigation/site-footer";
import type { AccountDailyReading, DailyDimensionJson, DailyFullJson } from "@/lib/readings/types";

export function DailyReadingPanel({ reading }: { reading: AccountDailyReading }) {
  const full = reading.full;
  if (!full) return <IncompleteReading reading={reading} />;

  const signal = getTodaySignal(full);
  const dimensions = normalizeDimensions(full);
  const confidence = full.signal ?? { confidence: 60, confidenceReasons: ["当前记录未保存完整稳定性依据"] };
  const firstAction = full.action?.firstAction ?? full.career.bestAction ?? reading.preview.shortAdvice;
  const avoidAction = full.action?.avoidAction ?? full.career.avoidAction ?? reading.preview.riskHint;

  return (
    <main className="mx-auto grid max-w-[var(--ds-layout-container-product)] gap-16 px-5 py-8 md:px-10 md:py-14">
      <section className="border border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ds-color-border-default)] px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)] md:px-8">
          <span>Today / {formatDate(reading.readingDate)}</span>
          <span>Personal Timing Intelligence</span>
        </header>
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="border-b border-[var(--ds-color-border-strong)] p-6 md:p-10 lg:border-b-0 lg:border-r">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)]">今日行动姿态</p>
            <h1 className="mt-6 text-[clamp(4.5rem,12vw,10rem)] font-black leading-[0.82] tracking-[-0.07em] text-[var(--ds-color-text-primary)]">
              {signal.label}
            </h1>
            <p className="mt-10 max-w-3xl text-base leading-8 text-[var(--ds-color-text-muted)] md:text-lg">{full.overall.summary}</p>
          </div>
          <div className="grid grid-rows-[auto_1fr_auto]">
            <div className="grid grid-cols-4 border-b border-[var(--ds-color-border-default)] text-center text-[10px] font-black uppercase tracking-[0.14em] text-[var(--ds-color-text-muted)]">
              {[
                ["Advance", "推进"],
                ["Observe", "观察"],
                ["Adjust", "调整"],
                ["Consolidate", "收敛"],
              ].map(([code, label]) => (
                <div
                  key={code}
                  className={`border-r border-[var(--ds-color-border-default)] px-2 py-4 last:border-r-0 ${
                    signal.label.startsWith(label) ? "bg-[var(--ds-color-brand-signal)] text-[var(--ds-color-brand-on-signal)]" : ""
                  }`}
                >
                  {code}
                </div>
              ))}
            </div>
            <div className="grid content-center gap-8 p-6 md:p-8">
              <DecisionLine index="01" label="今天最值得做" value={firstAction} />
              <DecisionLine index="02" label="今天最应该避免" value={avoidAction} risk />
            </div>
            <div className="border-t border-[var(--ds-color-border-default)] p-6 md:p-8">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">精确时机窗口</p>
              <p className="mt-3 text-xl font-black text-[var(--ds-color-text-primary)]">暂不输出</p>
              <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">
                在完成可追踪评分与稳定性验收前，不把固定早中晚模板包装成精确窗口。
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="dimensions-title">
        <div className="grid gap-5 border-b border-[var(--ds-color-border-strong)] pb-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)]">四维判断</p>
            <h2 id="dimensions-title" className="mt-4 text-4xl font-black leading-none tracking-[-0.04em] text-[var(--ds-color-text-primary)] md:text-6xl">
              不同领域，
              <br />
              不同节奏。
            </h2>
          </div>
          <p className="max-w-2xl text-sm leading-7 text-[var(--ds-color-text-muted)] lg:justify-self-end">
            各维度来自同一总体判断，但不会伪装成未经验证的精确时间窗口或具体场景结论。
          </p>
        </div>
        <div className="grid border-l border-[var(--ds-color-border-default)] md:grid-cols-2 xl:grid-cols-4">
          {dimensions.map((dimension, index) => (
            <DimensionBlock key={dimension.key} dimension={dimension} index={index + 1} />
          ))}
        </div>
      </section>

      <section className="grid border border-[var(--ds-color-border-strong)] lg:grid-cols-2">
        <ListBlock title="可以优先" items={full.yiJi?.suitable ?? full.do} />
        <ListBlock title="当前避免" items={full.yiJi?.avoid ?? full.avoid} risk />
        <div className="border-t border-[var(--ds-color-border-strong)] p-6 lg:col-span-2 md:p-8">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">今日主要风险</p>
          <p className="mt-4 max-w-4xl text-lg font-black leading-8 text-[var(--ds-color-text-primary)]">{full.riskReminder}</p>
        </div>
      </section>

      <details className="border-y border-[var(--ds-color-border-strong)]">
        <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-4 py-5 font-black text-[var(--ds-color-text-primary)]">
          <span>查看判断依据与置信度</span>
          <span className="text-xs text-[var(--ds-color-text-muted)]">主动展开 ＋</span>
        </summary>
        <div className="grid border-t border-[var(--ds-color-border-default)] md:grid-cols-2">
          {(full.basis ?? []).filter((item) => item.label !== "反馈校准").map((item) => (
            <div key={item.label} className="border-b border-r border-[var(--ds-color-border-default)] p-5 md:p-6">
              <p className="text-sm font-black text-[var(--ds-color-text-primary)]">{item.label}</p>
              <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">{item.content}</p>
            </div>
          ))}
          <div className="border-b border-r border-[var(--ds-color-border-default)] p-5 md:col-span-2 md:p-6">
            <p className="text-sm font-black text-[var(--ds-color-text-primary)]">判断置信度：{confidence.confidence}%</p>
            <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">
              该数值表示结构化输入与模型判断的一致程度，不代表现实成功概率。{confidence.confidenceReasons.join("；")}。
            </p>
          </div>
        </div>
      </details>

      <p className="border-l-4 border-[var(--ds-color-brand-signal)] py-2 pl-5 text-sm leading-7 text-[var(--ds-color-text-muted)]">
        FateZen AI 只提供行动时机参考，不保证现实结果，也不替代医疗、法律、财务或其他专业意见。决定仍由你作出。
      </p>

      <DailyShareCard reading={reading} />

      <div className="flex flex-wrap gap-3">
        <Link href="/chart" className="inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-strong)] px-5 text-sm font-bold">查看基础命盘</Link>
        <Link href="/account" className="inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-strong)] px-5 text-sm font-bold">账户设置</Link>
      </div>
      <SiteFooter />
    </main>
  );
}

function DecisionLine({ index, label, value, risk = false }: { index: string; label: string; value: string; risk?: boolean }) {
  return (
    <div className="grid gap-3 border-t border-[var(--ds-color-border-default)] pt-5 sm:grid-cols-[44px_1fr]">
      <span className="fz-display-number text-xs text-[var(--ds-color-text-muted)]">{index}</span>
      <div>
        <p className={`text-xs font-black uppercase tracking-[0.14em] ${risk ? "text-[var(--ds-color-text-muted)]" : "text-[var(--ds-color-text-primary)]"}`}>{label}</p>
        <p className="mt-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">{value}</p>
      </div>
    </div>
  );
}

function DimensionBlock({ dimension, index }: { dimension: DailyDimensionJson; index: number }) {
  return (
    <article className="min-h-80 border-b border-r border-[var(--ds-color-border-default)] p-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="fz-display-number text-xs text-[var(--ds-color-text-muted)]">0{index}</span>
        <span className="border border-[var(--ds-color-border-default)] px-2 py-1 text-[10px] font-black">{dimension.status}</span>
      </div>
      <h3 className="mt-8 text-2xl font-black tracking-[-0.03em] text-[var(--ds-color-text-primary)]">{dimension.title}</h3>
      <p className="mt-5 text-sm leading-7 text-[var(--ds-color-text-muted)]">{dimension.summary}</p>
      <p className="mt-6 border-t border-[var(--ds-color-border-default)] pt-5 text-sm font-black leading-6 text-[var(--ds-color-text-primary)]">{dimension.suggestion}</p>
      <p className="mt-3 text-xs leading-6 text-[var(--ds-color-text-muted)]">风险：{dimension.risk}</p>
    </article>
  );
}

function ListBlock({ title, items, risk = false }: { title: string; items: string[]; risk?: boolean }) {
  return (
    <div className={`p-6 md:p-8 ${risk ? "border-t border-[var(--ds-color-border-strong)] lg:border-l lg:border-t-0" : ""}`}>
      <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">{title}</p>
      <ul className="mt-6 border-t border-[var(--ds-color-border-default)]">
        {items.slice(0, 4).map((item, index) => (
          <li key={item} className="grid grid-cols-[36px_1fr] border-b border-[var(--ds-color-border-default)] py-4 text-sm leading-7 text-[var(--ds-color-text-muted)]">
            <span className="fz-display-number text-xs">0{index + 1}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function IncompleteReading({ reading }: { reading: AccountDailyReading }) {
  return (
    <main className="mx-auto grid max-w-[900px] gap-5 px-5 py-10 md:px-10">
      <section className="border border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)] p-6 md:p-10">
        <p className="text-sm font-bold text-[var(--ds-color-text-muted)]">{formatDate(reading.readingDate)}</p>
        <h1 className="mt-5 text-4xl font-black tracking-[-0.04em]">Today 记录需要重新生成</h1>
        <p className="mt-5 text-sm leading-7 text-[var(--ds-color-text-muted)]">这条旧记录只有预览数据。V1 完整内容免费开放，请重新生成当前日期结果。</p>
        <Link href="/daily" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-5 text-sm font-bold text-[var(--ds-color-action-on-action)]">重新生成</Link>
      </section>
    </main>
  );
}

function getTodaySignal(full: DailyFullJson) {
  const posture = full.decisionMode.posture;
  if (posture === "advance") return { label: "推进" };
  if (posture === "adjust") return { label: "调整" };
  if (posture === "consolidate") return { label: "适度收敛" };
  return { label: "观察" };
}

function normalizeDimensions(full: DailyFullJson): DailyDimensionJson[] {
  if (full.dimensions?.length) {
    return full.dimensions.slice(0, 4).map((item) => ({
      ...item,
      title: item.key === "wealth" ? "财务与资源" : item.key === "self" ? "自我" : item.title,
    }));
  }

  return [
    legacyDimension("career", "事业", full.career),
    legacyDimension("relationship", "关系", full.love),
    legacyDimension("wealth", "财务与资源", full.wealth),
    legacyDimension("self", "自我", full.self),
  ];
}

function legacyDimension(key: DailyDimensionJson["key"], title: string, item: { score: number; reading: string; bestAction: string; avoidAction: string }): DailyDimensionJson {
  return {
    key,
    title,
    status: item.score >= 75 ? "偏强" : item.score >= 60 ? "偏稳" : "需收束",
    signal: item.score,
    summary: item.reading,
    suggestion: item.bestAction,
    risk: item.avoidAction,
    suitableActions: [item.bestAction],
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

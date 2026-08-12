import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Today",
    label: "今日行动节奏",
    body: "根据个人结构与当天节律，给出正式状态、行动重点、风险提醒与判断依据。",
  },
  {
    number: "02",
    title: "Chart",
    label: "个人命盘基础",
    body: "把出生时间与地点转化为稳定的个人结构，为每天的判断建立一致基础。",
  },
  {
    number: "03",
    title: "Explain",
    label: "结构化解释",
    body: "模型负责计算，AI 负责翻译。解释不能改变结论，也不能承诺现实结果。",
  },
] as const;

const engineSteps = [
  ["个人结构", "出生信息与基础命盘"],
  ["当天节律", "时间、周期与规则信号"],
  ["结构化判断", "状态、重点、风险与依据"],
  ["行动参考", "你理解节奏，并保留最终决定权"],
] as const;

const faqs = [
  ["FateZen AI 是算命吗？", "不是。它关注行动时机，不预测确定的未来。产品帮助你理解当前更适合推进、观察、调整还是适度收敛。"],
  ["它会替我做决定吗？", "不会。FateZen AI 提供时机、节奏和风险参考，最终决定始终由你作出。"],
  ["建议一定准确吗？", "不一定，也没有任何工具能保证现实结果。建议必须结合现实信息、你的判断和必要的专业意见。"],
  ["为什么需要出生信息？", "出生日期、时间和地点用于建立个人结构，让判断来自同一套个性化基础，而不是所有人看到相同内容。"],
  ["不知道准确出生时间怎么办？", "仍可继续。相关结构会降低权重，产品需要明确提示信息不完整和置信度限制。"],
  ["V1 是否收费？", "不收费。V1 的核心能力可以直接使用，不设置任何商业化入口。"],
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="py-20 md:py-32">
      <div className="mx-auto max-w-[var(--ds-layout-container-product)] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--ds-color-text-muted)]">当前真实能力</p>
            <h2 id="features-title" className="mt-5 text-4xl font-black leading-[1.02] tracking-[-0.04em] text-[var(--ds-color-text-primary)] md:text-6xl">
              少一点功能堆叠，
              <br />
              多一点判断清晰。
            </h2>
          </div>
          <div className="border-t border-[var(--ds-color-border-strong)]">
            {features.map((feature) => (
              <article key={feature.number} className="grid gap-5 border-b border-[var(--ds-color-border-default)] py-8 md:grid-cols-[72px_1fr_1.35fr]">
                <span className="fz-display-number text-sm text-[var(--ds-color-text-muted)]">{feature.number}</span>
                <div>
                  <p className="text-2xl font-black tracking-[-0.03em] text-[var(--ds-color-text-primary)]">{feature.title}</p>
                  <p className="mt-2 text-xs font-bold text-[var(--ds-color-text-muted)]">{feature.label}</p>
                </div>
                <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">{feature.body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function TimingIntelligenceEngine() {
  return (
    <section id="how-it-works" aria-labelledby="engine-title" className="bg-[var(--ds-color-text-primary)] py-20 text-[var(--ds-color-text-inverse)] md:py-32" data-focus-surface="dark">
      <div className="mx-auto max-w-[var(--ds-layout-container-product)] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--ds-color-brand-signal)]">How it works</p>
            <h2 id="engine-title" className="mt-5 text-4xl font-black leading-[1.02] tracking-[-0.04em] md:text-6xl">
              从复杂时序，
              <br />
              到清楚行动。
            </h2>
            <p className="mt-6 max-w-xl text-base leading-8 text-[var(--ds-color-text-inverse-muted)]">
              东方时序框架提供结构线索，模型形成可追踪判断，AI 只负责把结果翻译成现代语言。
            </p>
          </div>
          <ol className="border-t border-[var(--ds-color-border-inverse)]">
            {engineSteps.map(([title, body], index) => (
              <li key={title} className="grid gap-4 border-b border-[var(--ds-color-border-inverse)] py-7 sm:grid-cols-[64px_0.8fr_1.2fr]">
                <span className="fz-display-number text-sm text-[var(--ds-color-brand-signal)]">0{index + 1}</span>
                <h3 className="text-lg font-black">{title}</h3>
                <p className="text-sm leading-7 text-[var(--ds-color-text-inverse-muted)]">{body}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-16 grid border border-[var(--ds-color-border-inverse)] md:grid-cols-[1fr_auto_1fr]">
          <div className="p-6 md:p-8">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-inverse-muted)]">模型负责</p>
            <p className="mt-4 text-2xl font-black">计算与结构</p>
          </div>
          <div className="hidden items-center border-x border-[var(--ds-color-border-inverse)] px-8 text-[var(--ds-color-brand-signal)] md:flex">→</div>
          <div className="bg-[var(--ds-color-brand-signal)] p-6 text-[var(--ds-color-brand-on-signal)] md:p-8">
            <p className="text-xs font-black uppercase tracking-[0.18em]">AI 负责</p>
            <p className="mt-4 text-2xl font-black">解释，不改写结论</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="py-20 md:py-32">
      <div className="mx-auto grid max-w-[var(--ds-layout-container-product)] gap-12 px-5 md:px-10 lg:grid-cols-[0.7fr_1.3fr]">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--ds-color-text-muted)]">使用边界</p>
          <h2 id="faq-title" className="mt-5 text-4xl font-black leading-[1.02] tracking-[-0.04em] text-[var(--ds-color-text-primary)] md:text-6xl">
            清楚说明，
            <br />
            不制造确定性。
          </h2>
        </div>
        <div className="border-t border-[var(--ds-color-border-strong)]">
          {faqs.map(([question, answer]) => (
            <details key={question} data-testid="faq-item" className="group border-b border-[var(--ds-color-border-default)]">
              <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-6 py-5 text-base font-black text-[var(--ds-color-text-primary)]">
                <span>{question}</span>
                <span aria-hidden="true" className="text-xl text-[var(--ds-color-text-muted)] group-open:rotate-45">＋</span>
              </summary>
              <p className="max-w-2xl pb-7 text-sm leading-7 text-[var(--ds-color-text-muted)]">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section id="final-cta" aria-labelledby="final-cta-title" className="px-5 pb-20 md:px-10 md:pb-32">
      <div className="mx-auto grid max-w-[var(--ds-layout-container-product)] border border-[var(--ds-color-border-strong)] lg:grid-cols-[1fr_auto]">
        <div className="p-7 md:p-12">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--ds-color-text-muted)]">Know When to Move.</p>
          <h2 id="final-cta-title" className="mt-6 max-w-4xl text-4xl font-black leading-[1.02] tracking-[-0.04em] text-[var(--ds-color-text-primary)] md:text-6xl">
            从个人结构开始，
            <br />
            看清今天的行动节奏。
          </h2>
        </div>
        <Link
          href="/register"
          className="flex min-h-40 items-center justify-center bg-[var(--ds-color-action-default)] px-10 text-base font-black text-[var(--ds-color-action-on-action)] transition-colors hover:bg-[var(--ds-color-action-hover)] lg:min-h-full lg:min-w-64"
        >
          创建个人档案 →
        </Link>
      </div>
    </section>
  );
}

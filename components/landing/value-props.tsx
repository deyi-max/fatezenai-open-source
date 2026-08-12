const items = [
  ["减少时机错误", "在匆忙推进或过度等待之前，多一层结构化的节奏判断。"],
  ["更清楚地安排一天", "把今天最值得做、最应该避免和需要留意的重点放在同一处。"],
  ["降低反复犹豫", "用推进、观察、调整或适度收敛四种姿态，帮助你收束下一步。"],
  ["保留自主决定权", "产品只提供时机、节奏与风险参考，决定本身始终由你作出。"],
];

export function ValueProps() {
  return (
    <section id="benefits" aria-labelledby="benefits-title" className="py-20 md:py-32">
      <div className="mx-auto max-w-[var(--ds-layout-container-product)] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--ds-color-text-muted)]">为什么需要时机判断</p>
            <h2 id="benefits-title" className="mt-5 text-4xl font-black leading-[1.02] tracking-[-0.04em] text-[var(--ds-color-text-primary)] md:text-6xl">
              决定方向之前，
              <br />
              先看清节奏。
            </h2>
          </div>
          <div className="border-t border-[var(--ds-color-border-strong)]">
            {items.map(([title, body], index) => (
              <article
                key={title}
                className="grid gap-4 border-b border-[var(--ds-color-border-default)] py-7 sm:grid-cols-[64px_0.75fr_1.25fr] sm:items-start"
              >
                <p className="fz-display-number text-sm text-[var(--ds-color-text-muted)]">0{index + 1}</p>
                <h3 className="text-lg font-black text-[var(--ds-color-text-primary)]">{title}</h3>
                <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">{body}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="mt-16 grid border border-[var(--ds-color-border-strong)] md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <SignalWord word="观察" caption="信息还不够清楚" />
          <Arrow />
          <SignalWord word="窗口" caption="条件开始对齐" active />
          <Arrow />
          <SignalWord word="行动" caption="把握下一步节奏" />
        </div>
      </div>
    </section>
  );
}

function SignalWord({ word, caption, active = false }: { word: string; caption: string; active?: boolean }) {
  return (
    <div className={`p-6 md:p-8 ${active ? "bg-[var(--ds-color-brand-signal)] text-[var(--ds-color-brand-on-signal)]" : ""}`}>
      <p className="text-3xl font-black tracking-[-0.04em]">{word}</p>
      <p className={`mt-4 text-xs leading-6 ${active ? "text-[var(--ds-color-brand-on-signal)]" : "text-[var(--ds-color-text-muted)]"}`}>
        {caption}
      </p>
    </div>
  );
}

function Arrow() {
  return (
    <div className="hidden items-center border-x border-[var(--ds-color-border-default)] px-4 text-[var(--ds-color-text-muted)] md:flex" aria-hidden="true">
      →
    </div>
  );
}

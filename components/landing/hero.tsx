import { HeroActions } from "@/components/landing/hero-actions";
import { ReadingPreview } from "@/components/landing/reading-preview";

export function Hero() {
  return (
    <section id="hero" className="mx-auto max-w-[var(--ds-layout-container-product)] px-5 py-8 md:px-10 md:py-12 lg:py-16">
      <div className="grid min-h-[680px] overflow-hidden border border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)] lg:grid-cols-[1.04fr_0.96fr]">
        <div className="flex flex-col justify-between gap-14 border-b border-[var(--ds-color-border-strong)] p-6 md:p-10 lg:border-b-0 lg:border-r lg:p-14">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[var(--ds-color-text-muted)]">Know When to Move.</p>
            <h1 className="mt-8 max-w-4xl text-[clamp(3rem,7vw,6.75rem)] font-black leading-[0.92] tracking-[-0.06em] text-[var(--ds-color-text-primary)]">
              在对的时间，
              <br />
              做对的下一步。
            </h1>
          </div>
          <div className="grid gap-7">
            <p className="max-w-xl text-base leading-8 text-[var(--ds-color-text-muted)] md:text-lg">
              FateZen AI 是个性化行动时机助手。它结合你的个人结构与当天节律，帮助你判断现在更适合推进、观察、调整，还是适度收敛。
            </p>
            <HeroActions />
          </div>
        </div>
        <div className="grid min-h-[520px] grid-rows-[auto_1fr] bg-[var(--ds-color-background-canvas)]">
          <div className="flex items-center justify-between border-b border-[var(--ds-color-border-default)] px-6 py-4 text-[11px] font-black uppercase tracking-[0.18em] text-[var(--ds-color-text-muted)] md:px-8">
            <span>Personal Timing Intelligence</span>
            <span>V1 / Free</span>
          </div>
          <ReadingPreview />
        </div>
      </div>
    </section>
  );
}

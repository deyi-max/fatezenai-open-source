import type { ReactNode } from "react";
import { TimingWindowMark } from "@/components/ui/timing-window-mark";
import { ElementBalance } from "@/components/ui/element-balance";

type AuthPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthPageShell({ eyebrow, title, description, children }: AuthPageShellProps) {
  const accountScope = (
    <div className="grid gap-4 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5">
      <div>
        <p className="text-sm font-bold text-[var(--ds-color-text-primary)]">账号会保存什么</p>
        <p className="mt-1 text-sm leading-6 text-[var(--ds-color-text-muted)]">
          出生档案、基础命盘、Today 判断和历史记录都会归属到当前账号。
        </p>
      </div>
      <ElementBalance />
    </div>
  );

  return (
    <main className="mx-auto grid max-w-[var(--ds-layout-container-product)] gap-8 px-5 py-8 md:px-10 md:py-12">
      <section className="relative overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-6 md:p-10">
        <div className="pointer-events-none absolute left-[36%] top-12 hidden opacity-60 xl:block">
          <TimingWindowMark sizeClassName="h-56 w-72" />
        </div>
        <div className="relative z-10 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <section className="grid gap-6 pt-2">
            <div className="grid gap-4">
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[var(--ds-color-action-default)]">
                {eyebrow}
              </p>
              <h1 className="max-w-2xl text-4xl font-bold leading-[1.02] text-[var(--ds-color-text-primary)] md:text-6xl">
                {title}
              </h1>
              <p className="max-w-2xl text-base leading-8 text-[var(--ds-color-text-muted)]">{description}</p>
            </div>
            <div className="hidden lg:block">{accountScope}</div>
          </section>
          {children}
          <div className="lg:hidden">{accountScope}</div>
        </div>
      </section>
    </main>
  );
}

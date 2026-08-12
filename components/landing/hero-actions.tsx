import Link from "next/link";

export function HeroActions() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href="/register"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-7 py-2 text-sm font-black text-[var(--ds-color-action-on-action)] transition-colors hover:bg-[var(--ds-color-action-hover)] sm:w-auto"
      >
        创建个人档案
      </Link>
      <Link
        href="#how-it-works"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-strong)] px-7 py-2 text-sm font-black text-[var(--ds-color-text-primary)] transition-colors hover:bg-[var(--ds-color-action-subtle)] sm:w-auto"
      >
        了解判断方式
      </Link>
    </div>
  );
}

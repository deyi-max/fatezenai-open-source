import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageShell } from "@/components/ui/page-shell";
import { InlineAlert } from "@/components/ui/inline-alert";

export default function NotFound() {
  return (
    <AppShell>
      <PageShell
        eyebrow="404"
        title="这个页面不存在"
        description="链接可能已经失效，或当前路径不在 FateZen AI V1 产品范围内。你可以回到账号、打开 Today，或重新进入命盘。"
      >
        <InlineAlert
          tone="information"
          title="没有找到页面"
          message="系统没有在当前路径找到可展示内容。"
          action={
            <div className="flex flex-wrap gap-3">
              <Link
                href="/account"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
              >
                回到账号
              </Link>
              <Link
                href="/daily"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:bg-[var(--ds-color-action-subtle)]"
              >
                打开 Today
              </Link>
            </div>
          }
        />
      </PageShell>
    </AppShell>
  );
}

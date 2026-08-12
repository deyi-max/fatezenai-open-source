import { AppShell } from "@/components/app-shell";
import { TimingWindowMark } from "@/components/ui/timing-window-mark";
import { PageShell } from "@/components/ui/page-shell";
import { Surface } from "@/components/ui/surface";

export default function DailyLoading() {
  return (
    <AppShell>
      <PageShell
        eyebrow="今日信号"
        title="正在打开 Today"
        description="系统正在载入今日模块。"
        aside={<TimingWindowMark marker="今" subtitle="今日 · 节律 · 行动" sizeClassName="h-56 w-72" />}
      >
        <Surface elevation="overlay" tone="base">
          <div className="h-2 overflow-hidden rounded-full bg-[var(--ds-color-action-subtle)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--ds-color-action-default)]" />
          </div>
        </Surface>
      </PageShell>
    </AppShell>
  );
}

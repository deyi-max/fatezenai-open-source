import { TimingWindowMark } from "@/components/ui/timing-window-mark";

type LoadingTimingWindowProps = {
  label?: string;
};

export function LoadingTimingWindow({ label = "正在生成" }: LoadingTimingWindowProps) {
  return (
    <div role="status" className="grid place-items-center gap-3 text-center text-[var(--ds-color-text-muted)]">
      <div className="animate-pulse">
        <TimingWindowMark marker="候" subtitle="Calculating" sizeClassName="h-36 w-40" />
      </div>
      <p className="text-sm font-semibold">{label}</p>
    </div>
  );
}

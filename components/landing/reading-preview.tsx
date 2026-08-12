import { Surface } from "@/components/ui/surface";

export function ReadingPreview() {
  return (
    <Surface className="flex h-full flex-col justify-between gap-10 !rounded-none !border-0 !p-6 md:!p-8 lg:!p-10" aria-label="时机窗口示意">
      <div className="grid grid-cols-4 border border-[var(--ds-color-border-default)] text-[10px] font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">
        {["Observe", "Adjust", "Window", "Move"].map((label, index) => (
          <span
            key={label}
            className={`px-2 py-3 text-center ${index > 0 ? "border-l border-[var(--ds-color-border-default)]" : ""} ${
              label === "Window" ? "bg-[var(--ds-color-brand-signal)] text-[var(--ds-color-brand-on-signal)]" : ""
            }`}
          >
            {label}
          </span>
        ))}
      </div>
      <div className="relative flex min-h-64 items-center" aria-hidden="true">
        <div className="absolute inset-x-0 h-px bg-[var(--ds-color-border-strong)]" />
        <div className="absolute left-0 h-3 w-3 border border-[var(--ds-color-border-strong)] bg-[var(--ds-color-background-canvas)]" />
        <div className="absolute left-[26%] h-7 w-px bg-[var(--ds-color-border-strong)]" />
        <div className="absolute left-[52%] flex h-36 w-[16%] min-w-16 items-center justify-center bg-[var(--ds-color-brand-signal)]">
          <span className="-rotate-90 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--ds-color-brand-on-signal)]">
            Timing Window
          </span>
        </div>
        <div className="absolute right-0 h-3 w-3 bg-[var(--ds-color-text-primary)]" />
        <div className="absolute inset-x-0 top-[calc(50%+5rem)] flex justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">
          <span>等待</span>
          <span>信号清晰</span>
          <span>行动</span>
        </div>
      </div>
      <div className="grid gap-px border border-[var(--ds-color-border-default)] bg-[var(--ds-color-border-default)] sm:grid-cols-3">
        <PreviewDatum label="输入" value="个人结构" />
        <PreviewDatum label="变量" value="当天节律" />
        <PreviewDatum label="输出" value="行动姿态" />
      </div>
    </Surface>
  );
}

function PreviewDatum({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--ds-color-surface-default)] p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[var(--ds-color-text-muted)]">{label}</p>
      <p className="mt-2 text-sm font-black text-[var(--ds-color-text-primary)]">{value}</p>
    </div>
  );
}

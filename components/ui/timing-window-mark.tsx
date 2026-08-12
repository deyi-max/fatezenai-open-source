type TimingWindowMarkProps = {
  marker?: string;
  subtitle?: string;
  sizeClassName?: string;
  className?: string;
};

export function TimingWindowMark({
  marker = "时",
  subtitle = "等待 · 对齐 · 行动",
  sizeClassName = "h-56 w-64 md:h-64 md:w-80",
  className = "",
}: TimingWindowMarkProps) {
  return (
    <div
      className={`grid content-center gap-5 border border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)] p-5 ${sizeClassName} ${className}`}
      aria-hidden="true"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch border border-[var(--ds-color-border-strong)]">
        <span className="grid min-h-16 place-items-center bg-[var(--ds-color-brand-anchor)] px-3 text-[10px] font-semibold tracking-[0.18em] text-[var(--ds-color-brand-on-anchor)]">
          WAIT
        </span>
        <span className="grid min-w-16 place-items-center bg-[var(--ds-color-brand-signal)] px-3 text-2xl font-semibold text-[var(--ds-color-brand-on-signal)]">
          {marker}
        </span>
        <span className="grid min-h-16 place-items-center bg-[var(--ds-color-brand-anchor)] px-3 text-[10px] font-semibold tracking-[0.18em] text-[var(--ds-color-brand-on-anchor)]">
          MOVE
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <span className="h-px bg-[var(--ds-color-border-strong)]" />
        <p className="text-center text-xs font-medium text-[var(--ds-color-text-muted)]">{subtitle}</p>
        <span className="h-px bg-[var(--ds-color-border-strong)]" />
      </div>
    </div>
  );
}

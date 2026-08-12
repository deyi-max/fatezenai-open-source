type DailySignalProps = {
  score: number;
  title: string;
  summary: string;
};

export function DailySignal({ score, title, summary }: DailySignalProps) {
  return (
    <div className="grid gap-4 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5">
      <p className="text-sm font-bold text-[var(--ds-color-text-primary)]">今日综合信号</p>
      <p className="fz-display-number text-7xl leading-none text-[var(--ds-color-text-primary)]">
        {score}<span className="text-2xl text-[var(--ds-color-action-default)]">/100</span>
      </p>
      <div className="grid gap-2">
        <h2 className="text-xl font-bold text-[var(--ds-color-text-primary)]">{title}</h2>
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">{summary}</p>
      </div>
    </div>
  );
}

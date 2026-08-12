import { Surface } from "@/components/ui/surface";
import type { NatalChart } from "@/lib/fortune/types";

export function TenGodsPanel({ chart }: { chart: NatalChart }) {
  const entries = Object.entries(chart.tenGods.distribution)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);
  const summary = chart.tenGods.structureSummary;

  return (
    <Surface className="grid gap-5" elevation="overlay" tone="base">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">十神结构</p>
        <h2 className="mt-2 text-2xl font-bold">行为模式线索</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          十神用于把命盘翻译成行动倾向：输出、财务与资源、规则压力、支持学习和同辈关系。
        </p>
      </div>
      <div className="grid gap-2">
        {entries.map(([name, value]) => (
          <div key={name} className="grid gap-2 rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-3 py-2 text-sm">
            <div className="flex items-center justify-between gap-3">
            <span className="font-semibold">{name}</span>
            <span className="text-[var(--ds-color-text-muted)]">{Number(value).toFixed(value % 1 === 0 ? 0 : 2)}</span>
            </div>
            <div className="h-1 rounded-full bg-[var(--ds-color-action-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--ds-color-action-default)]"
                style={{ width: `${Math.min(100, Math.max(8, Number(value) * 18))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-2 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3 text-sm leading-6 text-[var(--ds-color-text-muted)] sm:grid-cols-2">
        <SummaryMetric label="输出" value={summary.output} />
        <SummaryMetric label="财务与资源" value={summary.wealth} />
        <SummaryMetric label="规则压力" value={summary.authority} />
        <SummaryMetric label="支持学习" value={summary.resource} />
        <SummaryMetric label="自我同辈" value={summary.peer} />
      </div>
      <div className="grid gap-2 border-t border-[var(--ds-color-border-default)] pt-4 text-xs leading-5 text-[var(--ds-color-text-muted)]">
        {chart.tenGods.byHiddenStem.slice(0, 8).map((item) => (
          <p key={`${item.pillar}-${item.branch}-${item.stem}-${item.weight}`}>
            {pillarLabel(item.pillar)}支{item.branch}藏{item.stem}：{item.tenGod}（{weightLabel(item.weight)}）
          </p>
        ))}
      </div>
      <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
        重点：{chart.tenGods.interpretationKeys.join("；") || "结构分散，适合结合长期现实记录观察。"}
      </p>
    </Surface>
  );
}

function SummaryMetric({ label, value }: { label: string; value: number }) {
  return (
    <p className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="font-bold text-[var(--ds-color-text-primary)]">{value.toFixed(1)}</span>
    </p>
  );
}

function pillarLabel(pillar: "year" | "month" | "day" | "hour") {
  const labels = {
    year: "年",
    month: "月",
    day: "日",
    hour: "时",
  };
  return labels[pillar];
}

function weightLabel(weight: "main" | "middle" | "residual") {
  const labels = {
    main: "本气",
    middle: "中气",
    residual: "余气",
  };
  return labels[weight];
}

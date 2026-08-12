import { Surface } from "@/components/ui/surface";
import type { NatalChart } from "@/lib/fortune/types";

const sihuaLabels = [
  ["huaLu", "化禄"],
  ["huaQuan", "化权"],
  ["huaKe", "化科"],
  ["huaJi", "化忌"],
] as const;

const confidenceLabels: Record<NatalChart["pattern"]["confidence"], string> = {
  low: "低",
  medium: "中",
  high: "高",
};

export function SihuaPatternPanel({ chart }: { chart: NatalChart }) {
  return (
    <Surface className="grid gap-4" elevation="overlay" tone="base">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">四化与格局初判</p>
        <h2 className="mt-2 text-2xl font-bold">机会、压力和长期结构</h2>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {sihuaLabels.map(([key, label]) => {
          const item = chart.sihua[key];
          return (
            <div key={key} className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
              <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">{label}</p>
              {item ? (
                <p className="mt-2 text-sm leading-6 text-[var(--ds-color-text-muted)]">
                  {item.star} 在 {item.palace}
                </p>
              ) : (
                <p className="mt-2 text-sm leading-6 text-[var(--ds-color-text-muted)]">待结合完整星曜继续校准</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <PatternBlock title="八字格局" items={chart.pattern.baziPatterns} />
        <PatternBlock title="紫微格局" items={chart.pattern.ziweiPatterns} />
        <PatternBlock title="优势结构" items={chart.pattern.strengthPatterns} />
        <PatternBlock title="风险结构" items={chart.pattern.riskPatterns} tone="risk" />
      </div>

      <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3 text-sm leading-7 text-[var(--ds-color-text-muted)]">
        <p className="font-semibold text-[var(--ds-color-text-primary)]">
          判断置信度：{confidenceLabels[chart.pattern.confidence]}
        </p>
        {chart.pattern.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>
    </Surface>
  );
}

function PatternBlock({
  title,
  items,
  tone = "normal",
}: {
  title: string;
  items: string[];
  tone?: "normal" | "risk";
}) {
  return (
    <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
      <p className="text-sm font-semibold">{title}</p>
      <div className="mt-2 grid gap-2 text-sm leading-6 text-[var(--ds-color-text-muted)]">
        {items.length > 0 ? (
          items.map((item) => (
            <p key={item} className={tone === "risk" ? "text-[var(--ds-color-status-destructive)]" : undefined}>
              {item}
            </p>
          ))
        ) : (
          <p>暂无明显集中信号，后续结合现实验证继续观察。</p>
        )}
      </div>
    </div>
  );
}

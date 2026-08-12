import { Surface } from "@/components/ui/surface";
import { ELEMENT_KEYS, ELEMENT_LABELS } from "@/lib/fortune/constants";
import type { NatalChart } from "@/lib/fortune/types";

const elementColors = {
  wood: "var(--ds-color-status-success)",
  fire: "var(--ds-color-status-destructive)",
  earth: "var(--ds-color-status-warning)",
  metal: "var(--ds-color-data-visualization-missing)",
  water: "var(--ds-color-status-info)",
};

export function FiveElementsPanel({ chart }: { chart: NatalChart }) {
  const max = Math.max(...Object.values(chart.fiveElements.scores), 1);

  return (
    <Surface className="grid gap-5" elevation="overlay" tone="base">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">五行强弱</p>
        <h2 className="mt-2 text-2xl font-bold">喜忌与平衡方向</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          五行不是装饰色，而是后续每日判断、行动建议和风险提醒的基础权重。
        </p>
      </div>
      <div className="grid gap-3">
        {ELEMENT_KEYS.map((element) => {
          const value = chart.fiveElements.scores[element];
          return (
            <div key={element} className="grid gap-2 border-b border-[var(--ds-color-border-default)] pb-3 last:border-b-0 last:pb-0">
              <div className="flex items-end justify-between gap-3 text-sm font-semibold">
                <span>{ELEMENT_LABELS[element]}</span>
                <span className="fz-display-number text-3xl leading-none text-[var(--ds-color-text-primary)]">{value}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--ds-color-action-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--ds-color-action-default)]"
                  style={{
                    width: `${Math.max(8, (value / max) * 100)}%`,
                    backgroundColor: elementColors[element],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 text-sm leading-7 text-[var(--ds-color-text-muted)]">
        <p><span className="font-semibold text-[var(--ds-color-text-primary)]">偏旺：</span>{labelList(chart.fiveElements.dominant) || "无明显偏旺"}</p>
        <p><span className="font-semibold text-[var(--ds-color-text-primary)]">偏弱：</span>{labelList(chart.fiveElements.weak) || "无明显偏弱"}</p>
        <p><span className="font-semibold text-[var(--ds-color-action-default)]">建议补足：</span>{labelList(chart.fiveElements.favorable) || "保持节律稳定"}</p>
      </div>
    </Surface>
  );
}

function labelList(elements: string[]) {
  return elements.map((element) => ELEMENT_LABELS[element as keyof typeof ELEMENT_LABELS]).filter(Boolean).join("、");
}

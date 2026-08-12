import { Surface } from "@/components/ui/surface";
import { ELEMENT_LABELS } from "@/lib/fortune/constants";
import type { NatalChart, Pillar } from "@/lib/fortune/types";

const pillarLabels = [
  ["year", "年柱"],
  ["month", "月柱"],
  ["day", "日柱"],
  ["hour", "时柱"],
] as const;

export function BaziPillars({ chart }: { chart: NatalChart }) {
  return (
    <Surface className="grid gap-5" elevation="overlay" tone="base">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">八字四柱</p>
        <h2 className="mt-2 text-2xl font-bold">日主与四柱结构</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          四柱用于建立年、月、日、时的结构底盘；日柱代表核心参照，时柱会受出生时间和经度校正影响。
        </p>
      </div>
      <div className="grid overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] sm:grid-cols-4">
        {pillarLabels.map(([key, label]) => (
          <PillarCard key={key} label={label} pillar={chart.bazi.pillars[key]} />
        ))}
      </div>
    </Surface>
  );
}

function PillarCard({ label, pillar }: { label: string; pillar: Pillar | null }) {
  return (
    <div className="border-b border-[var(--ds-color-border-default)] p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <p className="text-xs font-semibold text-[var(--ds-color-action-default)]">{label}</p>
      {pillar ? (
        <>
          <p className="fz-display-number mt-2 text-4xl leading-none text-[var(--ds-color-text-primary)]">{pillar.stem}{pillar.branch}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--ds-color-text-muted)]">
            {ELEMENT_LABELS[pillar.stemElement]}干 / {ELEMENT_LABELS[pillar.branchElement]}支 · {pillar.tenGod}
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm leading-6 text-[var(--ds-color-text-muted)]">出生时间未知，时柱暂不做确定判断。</p>
      )}
    </div>
  );
}

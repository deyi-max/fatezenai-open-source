import type { NatalChart } from "@/lib/fortune/types";

type ZiweiPalacePreviewProps = {
  chart: NatalChart;
};

export function ZiweiPalacePreview({ chart }: ZiweiPalacePreviewProps) {
  const mingGong = chart.ziwei.palaces.find((palace) => palace.isMingGong);
  const shenGong = chart.ziwei.palaces.find((palace) => palace.isShenGong);

  return (
    <div className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 md:grid-cols-2">
      <Palace title="命宫" name={mingGong?.name ?? chart.ziwei.mingGong} stars={mingGong?.mainStars ?? []} />
      <Palace title="身宫" name={shenGong?.name ?? chart.ziwei.shenGong} stars={shenGong?.mainStars ?? []} />
    </div>
  );
}

function Palace({ title, name, stars }: { title: string; name: string; stars: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[var(--ds-color-action-default)]">{title}</p>
      <p className="mt-1 text-xl font-bold text-[var(--ds-color-text-primary)]">{name}</p>
      <p className="mt-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">
        {stars.length > 0 ? stars.join("、") : "无主星，需借对宫观察"}
      </p>
    </div>
  );
}

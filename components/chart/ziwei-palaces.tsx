import { Surface } from "@/components/ui/surface";
import { ZIWEI_MAJOR_STARS } from "@/lib/fortune/constants";
import type { NatalChart } from "@/lib/fortune/types";

export function ZiweiPalaces({ chart }: { chart: NatalChart }) {
  const presentMajorStars = new Set(chart.ziwei.mainStars.map((star) => star.name));
  const missingMajorStars = ZIWEI_MAJOR_STARS.filter((star) => !presentMajorStars.has(star));
  const assistantPlacements = buildStarPlacements(chart, "assistantStars");
  const maleficPlacements = buildStarPlacements(chart, "maleficStars");

  return (
    <Surface className="grid gap-5" elevation="overlay" tone="base">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">紫微十二宫</p>
        <h2 className="mt-2 text-2xl font-bold">命宫、身宫与星曜分布</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          十二宫按命盘矩阵展示，优先看命宫、身宫、三方四正，再结合星曜落点判断。
        </p>
      </div>
      <div className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 text-sm leading-7 text-[var(--ds-color-text-muted)] sm:grid-cols-[0.78fr_1.22fr]">
        <p className="font-semibold text-[var(--ds-color-text-primary)]">
          十四主星：已定位 {presentMajorStars.size}/14
          {missingMajorStars.length > 0 ? `，待校准：${missingMajorStars.join("、")}` : "，完整覆盖"}
        </p>
        <p>
          四化需要结合下方“化禄、化权、化科、化忌”和目标宫位一起看，不能只按单颗星下结论。
        </p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <StarPlacementSummary title="辅星落点" items={assistantPlacements} emptyText="本盘未形成明显辅星集中信号。" />
        <StarPlacementSummary title="煞星落点" items={maleficPlacements} emptyText="本盘未形成明显煞星集中信号。" tone="risk" />
      </div>
      <div className="grid overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] sm:grid-cols-2 xl:grid-cols-3">
        {chart.ziwei.palaces.map((palace) => (
          <div
            key={`${palace.name}-${palace.earthlyBranch}`}
            className={`min-h-44 border-b border-[var(--ds-color-border-default)] p-4 last:border-b-0 sm:border-r sm:[&:nth-child(2n)]:border-r-0 xl:[&:nth-child(2n)]:border-r xl:[&:nth-child(3n)]:border-r-0 ${
              palace.isMingGong || palace.isShenGong ? "bg-[var(--ds-color-action-subtle)]" : "bg-transparent"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-lg font-bold">{palace.name}</p>
              <p className="rounded-full border border-[var(--ds-color-border-default)] px-2 py-1 text-xs text-[var(--ds-color-action-default)]">
                {palace.isMingGong ? "命宫" : palace.isShenGong ? "身宫" : palace.earthlyBranch}
              </p>
            </div>
            <p className="mt-3 min-h-10 text-sm font-semibold leading-6 text-[var(--ds-color-text-primary)]">
              {palace.mainStars.length > 0 ? palace.mainStars.join("、") : "无主星，需借对宫观察"}
            </p>
            <p className="mt-3 text-xs leading-5 text-[var(--ds-color-text-muted)]">
              三方：{palace.triadPalaces.join("、")}；对宫：{palace.oppositePalace}
            </p>
            {palace.assistantStars.length > 0 ? (
              <p className="mt-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">辅星：{palace.assistantStars.join("、")}</p>
            ) : null}
            {palace.maleficStars.length > 0 ? (
              <p className="mt-2 text-xs leading-5 text-[var(--ds-color-status-destructive)]">煞星：{palace.maleficStars.join("、")}</p>
            ) : null}
            <p className="mt-2 text-xs leading-5 text-[var(--ds-color-action-default)]">
              星曜数：{palace.allStars.length} · 大限：
              {palace.decadal.startAge && palace.decadal.endAge
                ? `${palace.decadal.startAge}-${palace.decadal.endAge}岁`
                : "待定"}
            </p>
          </div>
        ))}
      </div>
    </Surface>
  );
}

function buildStarPlacements(chart: NatalChart, key: "assistantStars" | "maleficStars") {
  return chart.ziwei.palaces
    .filter((palace) => palace[key].length > 0)
    .map((palace) => ({
      palace: palace.name,
      stars: palace[key],
      isMingGong: palace.isMingGong,
      isShenGong: palace.isShenGong,
    }));
}

function StarPlacementSummary({
  title,
  items,
  emptyText,
  tone = "normal",
}: {
  title: string;
  items: Array<{ palace: string; stars: string[]; isMingGong: boolean; isShenGong: boolean }>;
  emptyText: string;
  tone?: "normal" | "risk";
}) {
  return (
    <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
      <p className={`text-sm font-semibold ${tone === "risk" ? "text-[var(--ds-color-status-destructive)]" : "text-[var(--ds-color-action-default)]"}`}>{title}</p>
      <div className="mt-2 grid gap-2 text-xs leading-5 text-[var(--ds-color-text-muted)]">
        {items.length > 0 ? (
          items.map((item) => (
            <p key={`${title}-${item.palace}`}>
              <span className="font-semibold text-[var(--ds-color-text-primary)]">
                {item.palace}
                {item.isMingGong ? "（命宫）" : item.isShenGong ? "（身宫）" : ""}
              </span>
              ：{item.stars.join("、")}
            </p>
          ))
        ) : (
          <p>{emptyText}</p>
        )}
      </div>
    </div>
  );
}

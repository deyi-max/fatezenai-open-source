type ElementBalanceItem = {
  key: "wood" | "fire" | "earth" | "metal" | "water";
  label: string;
  value: number;
};

const elementColors: Record<ElementBalanceItem["key"], string> = {
  wood: "var(--ds-color-action-default)",
  fire: "var(--ds-color-data-visualization-series4)",
  earth: "var(--ds-color-data-visualization-series6)",
  metal: "var(--ds-color-data-visualization-missing)",
  water: "var(--ds-color-data-visualization-series5)",
};

const defaultItems: ElementBalanceItem[] = [
  { key: "wood", label: "木", value: 86 },
  { key: "fire", label: "火", value: 43 },
  { key: "earth", label: "土", value: 62 },
  { key: "metal", label: "金", value: 71 },
  { key: "water", label: "水", value: 55 },
];

export function ElementBalance({
  items = defaultItems,
  className = "",
}: {
  items?: ElementBalanceItem[];
  className?: string;
}) {
  return (
    <div className={`grid gap-4 md:grid-cols-5 ${className}`}>
      {items.map((item) => (
        <div key={item.key} className="min-w-0 border-t border-[var(--ds-color-border-default)] pt-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm text-[var(--ds-color-text-muted)]">{item.label}</span>
            <span className="text-3xl font-bold leading-none text-[var(--ds-color-text-primary)]">{item.value}</span>
          </div>
          <div className="mt-3 h-1 rounded-full bg-[var(--ds-color-action-subtle)]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(0, Math.min(100, item.value))}%`,
                background: elementColors[item.key],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

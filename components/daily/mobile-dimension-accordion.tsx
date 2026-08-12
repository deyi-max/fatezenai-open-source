"use client";

import { useState } from "react";
import {
  BriefcaseBusiness,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Heart,
  UserRound,
} from "lucide-react";
import type { DailyFullJson } from "@/lib/readings/types";

type DailyDimension = NonNullable<DailyFullJson["dimensions"]>[number];

type MobileDimensionAccordionProps = {
  dimensions: DailyDimension[];
};

export function MobileDimensionAccordion({ dimensions }: MobileDimensionAccordionProps) {
  const items = dimensions.slice(0, 4);
  const [openKey, setOpenKey] = useState<DailyDimension["key"] | null>(items[0]?.key ?? null);

  return (
    <div className="grid gap-3" data-testid="mobile-dimension-accordion">
      {items.map((dimension) => {
        const config = mobileDimensionConfig(dimension.key);
        const isOpen = openKey === dimension.key;

        return (
          <div
            key={dimension.key}
            className={[
              "overflow-hidden rounded-[var(--ds-radius-lg)] border bg-[var(--ds-color-surface-default)] transition",
              isOpen ? "border-[var(--ds-color-action-default)]" : "border-[var(--ds-color-border-default)]",
            ].join(" ")}
          >
            <button
              type="button"
              className="flex min-h-[74px] w-full items-center gap-3 px-4 py-3 text-left"
              aria-expanded={isOpen}
              onClick={() => setOpenKey(isOpen ? null : dimension.key)}
            >
              <span className={`grid size-11 shrink-0 place-items-center rounded-full border border-[var(--ds-color-border-default)] ${config.iconBg} ${config.text}`}>
                {config.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-lg font-black ${config.text}`}>{mobileDimensionTitle(dimension)}</span>
              </span>
              <span className={`fz-display-number whitespace-nowrap text-4xl leading-none ${config.text}`}>
                {dimension.signal}<span className="text-base">/100</span>
              </span>
              <span className="grid size-8 shrink-0 place-items-center text-[var(--ds-color-text-muted)]">
                {isOpen ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
              </span>
            </button>

            {isOpen ? (
              <div className="border-t border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 pb-5 pt-4">
                <div className="grid gap-4">
                  <MobileDimensionFact label="建议" value={dimension.suggestion} />
                  <MobileDimensionFact label="风险提示" value={dimension.risk} danger />
                  <div>
                    <p className="text-sm font-black text-[var(--ds-color-action-default)]">适合行动</p>
                    <ul className="mt-3 grid gap-2 text-sm font-semibold leading-6 text-[var(--ds-color-text-muted)]">
                      {dimension.suitableActions.slice(0, 4).map((action) => (
                        <li key={action} className="flex gap-2">
                          <span className="text-[var(--ds-color-action-default)]">✓</span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function MobileDimensionFact({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return (
    <div>
      <p className={`text-sm font-black ${danger ? "text-[var(--ds-color-status-destructive)]" : "text-[var(--ds-color-action-default)]"}`}>{label}</p>
      <p className="mt-2 text-sm font-semibold leading-7 text-[var(--ds-color-text-muted)]">{value}</p>
    </div>
  );
}

function mobileDimensionTitle(dimension: DailyDimension) {
  if (dimension.key === "self") return "健康";
  return dimension.title;
}

function mobileDimensionConfig(key: DailyDimension["key"]) {
  if (key === "wealth") {
    return {
      iconBg: "bg-[var(--ds-color-status-warning-subtle)]",
      text: "text-[var(--ds-color-data-visualization-series6)]",
      icon: <CircleDollarSign className="size-5" />,
    };
  }
  if (key === "relationship") {
    return {
      iconBg: "bg-[var(--ds-color-status-destructive-subtle)]",
      text: "text-[var(--ds-color-status-destructive)]",
      icon: <Heart className="size-5" />,
    };
  }
  if (key === "self") {
    return {
      iconBg: "bg-[var(--ds-color-status-info-subtle)]",
      text: "text-[var(--ds-color-data-visualization-series5)]",
      icon: <UserRound className="size-5" />,
    };
  }
  return {
    iconBg: "bg-[var(--ds-color-action-subtle)]",
    text: "text-[var(--ds-color-action-default)]",
    icon: <BriefcaseBusiness className="size-5" />,
  };
}

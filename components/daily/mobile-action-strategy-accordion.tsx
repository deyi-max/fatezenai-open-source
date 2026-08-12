"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ListChecks,
  MessageCircle,
  Target,
  TriangleAlert,
} from "lucide-react";

export type MobileActionStrategyItem = {
  key: "decision" | "communication" | "doing" | "risk";
  title: string;
  subtitle: string;
  suggestionLabel?: "建议" | "表现";
  suggestion: string;
  risk: string;
  action: string[];
};

export function MobileActionStrategyAccordion({ items }: { items: MobileActionStrategyItem[] }) {
  const [openKey, setOpenKey] = useState<MobileActionStrategyItem["key"]>("doing");

  return (
    <div className="grid gap-3" data-testid="mobile-action-strategy-accordion">
      {items.map((item) => {
        const isOpen = openKey === item.key;
        const isRisk = item.key === "risk";
        const iconClass = isRisk ? "text-[var(--ds-color-status-destructive)] bg-[var(--ds-color-status-destructive-subtle)]" : "text-[var(--ds-color-action-default)] bg-[var(--ds-color-action-subtle)]";

        return (
          <div
            key={item.key}
            className={[
              "overflow-hidden rounded-[var(--ds-radius-lg)] border bg-[var(--ds-color-surface-default)] transition",
              isOpen ? "border-[var(--ds-color-action-default)]" : "border-[var(--ds-color-border-default)]",
            ].join(" ")}
          >
            <button
              type="button"
              className="flex min-h-[78px] w-full items-center gap-3 px-4 py-3 text-left"
              aria-expanded={isOpen}
              onClick={() => setOpenKey(item.key)}
            >
              <span className={`grid size-11 shrink-0 place-items-center rounded-full border border-[var(--ds-color-border-default)] ${iconClass}`}>
                {actionStrategyIcon(item.key)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-black text-[var(--ds-color-text-primary)]">{item.title}</span>
                <span className="mt-1 block text-xs font-semibold leading-5 text-[var(--ds-color-text-muted)]">{item.subtitle}</span>
              </span>
              <span className="grid size-8 shrink-0 place-items-center text-[var(--ds-color-text-muted)]">
                {isOpen ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
              </span>
            </button>

            {isOpen ? (
              <div className="border-t border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 pb-5 pt-4">
                <div className="grid gap-4">
                  <ActionStrategyFact label={item.suggestionLabel ?? "建议"} value={item.suggestion} tone={isRisk ? "risk" : "good"} />
                  <ActionStrategyFact label="风险" value={item.risk} tone="risk" />
                  <div>
                    <p className="text-sm font-black text-[var(--ds-color-action-default)]">今天可以这样做</p>
                    <ul className="mt-3 grid gap-2 text-sm font-semibold leading-6 text-[var(--ds-color-text-muted)]">
                      {item.action.map((action) => (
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

function ActionStrategyFact({ label, value, tone }: { label: string; value: string; tone: "good" | "risk" }) {
  return (
    <div>
      <p className={`text-sm font-black ${tone === "risk" ? "text-[var(--ds-color-status-destructive)]" : "text-[var(--ds-color-action-default)]"}`}>{label}</p>
      <p className="mt-2 text-sm font-semibold leading-7 text-[var(--ds-color-text-muted)]">{value}</p>
    </div>
  );
}

function actionStrategyIcon(key: MobileActionStrategyItem["key"]) {
  if (key === "communication") return <MessageCircle className="size-5" />;
  if (key === "doing") return <ListChecks className="size-5" />;
  if (key === "risk") return <TriangleAlert className="size-5" />;
  return <Target className="size-5" />;
}

import type { ReactNode } from "react";
import { Surface } from "@/components/ui/surface";

export type InlineAlertTone = "information" | "success" | "warning" | "destructive";
export type InlineAlertSize = "sm" | "md";

export type InlineAlertProps = {
  title: string;
  message: ReactNode;
  action?: ReactNode;
  tone?: InlineAlertTone;
  size?: InlineAlertSize;
  announce?: boolean;
};

const toneCopy: Record<InlineAlertTone, { label: string; className: string; marker: string }> = {
  information: {
    label: "信息",
    className: "border-[var(--ds-color-status-info)] bg-[var(--ds-color-status-info-subtle)] text-[var(--ds-color-status-info-strong)]",
    marker: "i",
  },
  success: {
    label: "已确认",
    className: "border-[var(--ds-color-status-success)] bg-[var(--ds-color-status-success-subtle)] text-[var(--ds-color-status-success-strong)]",
    marker: "✓",
  },
  warning: {
    label: "需要确认",
    className: "border-[var(--ds-color-status-warning)] bg-[var(--ds-color-status-warning-subtle)] text-[var(--ds-color-status-warning-strong)]",
    marker: "!",
  },
  destructive: {
    label: "需要处理",
    className: "border-[var(--ds-color-status-destructive)] bg-[var(--ds-color-status-destructive-subtle)] text-[var(--ds-color-status-destructive-strong)]",
    marker: "×",
  },
};

export function InlineAlert({
  title,
  message,
  action,
  tone = "information",
  size = "md",
  announce = true,
}: InlineAlertProps) {
  const toneMeta = toneCopy[tone];
  const liveRole = tone === "destructive" ? "alert" : "status";

  return (
    <Surface
      tone="base"
      elevation="base"
      className={`relative overflow-hidden ${size === "sm" ? "p-[var(--ds-spacing-4)]" : "p-[var(--ds-spacing-6)]"}`}
    >
      <div
        data-tone={tone}
        data-size={size}
        className="relative z-[var(--ds-z-index-raised)] grid gap-[var(--ds-spacing-4)]"
        role={announce ? liveRole : undefined}
      >
        <span className={`inline-flex w-fit items-center gap-[var(--ds-spacing-2)] rounded-[var(--ds-radius-pill)] border-[length:var(--ds-border-width-hairline)] px-[var(--ds-spacing-3)] py-[var(--ds-spacing-1)] font-[family-name:var(--ds-typography-overline-font-family)] text-[length:var(--ds-typography-overline-font-size-desktop)] font-[var(--ds-typography-overline-font-weight)] uppercase leading-[var(--ds-typography-overline-line-height)] tracking-[var(--ds-typography-overline-letter-spacing)] ${toneMeta.className}`}>
          <span aria-hidden="true">{toneMeta.marker}</span>
          {toneMeta.label}
        </span>
        <div className="grid max-w-[var(--ds-layout-reading-width)] gap-[var(--ds-spacing-2)]">
          <h2 className={`${size === "sm" ? "text-[length:var(--ds-typography-h5-font-size-desktop)]" : "text-[length:var(--ds-typography-h4-font-size-desktop)]"} font-[family-name:var(--ds-typography-h4-font-family)] font-[var(--ds-typography-h4-font-weight)] leading-[var(--ds-typography-h4-line-height)] text-[var(--ds-color-text-primary)]`}>
            {title}
          </h2>
          <div className="font-[family-name:var(--ds-typography-body-font-family)] text-[length:var(--ds-typography-body-font-size-desktop)] leading-[var(--ds-typography-body-line-height)] text-[var(--ds-color-text-muted)]">
            {message}
          </div>
        </div>
        {action ? <div className="flex items-center">{action}</div> : null}
      </div>
    </Surface>
  );
}

import type { ReactNode } from "react";

export type EmptyStateVariant = "firstUse" | "noResult" | "cleared";
export type EmptyStateSize = "sm" | "md" | "lg";

export type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
  variant?: EmptyStateVariant;
  size?: EmptyStateSize;
};

const variants: Record<EmptyStateVariant, { label: string; marker: string; colorClass: string; borderClass: string }> = {
  firstUse: {
    label: "首次使用",
    marker: "+",
    colorClass: "text-[var(--ds-color-text-primary)]",
    borderClass: "border-[var(--ds-color-status-info)]",
  },
  noResult: {
    label: "无匹配结果",
    marker: "○",
    colorClass: "text-[var(--ds-color-text-muted)]",
    borderClass: "border-[var(--ds-color-border-default)]",
  },
  cleared: {
    label: "已清空",
    marker: "✓",
    colorClass: "text-[var(--ds-color-text-primary)]",
    borderClass: "border-[var(--ds-color-status-success)]",
  },
};

const sizes: Record<EmptyStateSize, string> = {
  sm: "max-w-[var(--ds-layout-reading-width)] gap-[var(--ds-spacing-2)] p-[var(--ds-spacing-4)]",
  md: "max-w-[var(--ds-layout-reading-width)] gap-[var(--ds-spacing-3)] p-[var(--ds-spacing-6)]",
  lg: "max-w-[var(--ds-layout-container-product)] gap-[var(--ds-spacing-4)] p-[var(--ds-spacing-8)]",
};

export function EmptyState({
  title,
  description,
  action,
  variant = "noResult",
  size = "md",
}: EmptyStateProps) {
  const state = variants[variant];

  return (
    <section
      data-variant={variant}
      data-size={size}
      className="grid place-items-center rounded-[var(--ds-component-surface-radius)] border-[length:var(--ds-border-width-hairline)] border-[var(--ds-component-surface-border)] bg-[var(--ds-component-surface-background-default)] text-center"
    >
      <div className={`grid justify-items-center ${sizes[size]}`}>
        <div
          aria-hidden="true"
          className={`grid size-[var(--ds-spacing-8)] place-items-center rounded-[var(--ds-radius-pill)] border-[length:var(--ds-border-width-hairline)] font-[family-name:var(--ds-typography-h5-font-family)] text-[length:var(--ds-typography-h5-font-size-desktop)] font-[var(--ds-typography-h5-font-weight)] ${state.colorClass} ${state.borderClass}`}
        >
          {state.marker}
        </div>
        <p className={`font-[family-name:var(--ds-typography-label-font-family)] text-[length:var(--ds-typography-label-font-size-desktop)] font-[var(--ds-typography-label-font-weight)] leading-[var(--ds-typography-label-line-height)] ${state.colorClass}`}>
          {state.label}
        </p>
        <h2 className="font-[family-name:var(--ds-typography-h5-font-family)] text-[length:var(--ds-typography-h5-font-size-desktop)] font-[var(--ds-typography-h5-font-weight)] leading-[var(--ds-typography-h5-line-height)] text-[var(--ds-color-text-primary)]">
          {title}
        </h2>
        <p className="font-[family-name:var(--ds-typography-body-small-font-family)] text-[length:var(--ds-typography-body-small-font-size-desktop)] leading-[var(--ds-typography-body-small-line-height)] text-[var(--ds-color-text-muted)]">
          {description}
        </p>
        {action ? <div className="flex justify-center">{action}</div> : null}
      </div>
    </section>
  );
}

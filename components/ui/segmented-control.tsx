"use client";

import type { KeyboardEventHandler } from "react";

export type SegmentedControlItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SegmentedControlSize = "sm" | "md" | "lg";

export type SegmentedControlProps = {
  label: string;
  value: string;
  items: SegmentedControlItem[];
  disabled?: boolean;
  size?: SegmentedControlSize;
  onChange: (value: string) => void;
};

const sizeClasses: Record<SegmentedControlSize, string> = {
  sm: "px-[var(--ds-spacing-3)] py-[var(--ds-spacing-1)] text-[length:var(--ds-typography-body-small-font-size-desktop)]",
  md: "px-[var(--ds-spacing-4)] py-[var(--ds-spacing-2)] text-[length:var(--ds-typography-button-font-size-desktop)]",
  lg: "px-[var(--ds-spacing-5)] py-[var(--ds-spacing-3)] text-[length:var(--ds-typography-body-large-font-size-desktop)]",
};

export function SegmentedControl({
  label,
  value,
  items,
  disabled = false,
  size = "md",
  onChange,
}: SegmentedControlProps) {
  const selectedItem = items.find((item) => item.value === value && !item.disabled);
  const tabStopValue = selectedItem?.value ?? items.find((item) => !item.disabled)?.value;

  const handleKeyDown: KeyboardEventHandler<HTMLButtonElement> = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [],
    );
    const currentIndex = buttons.indexOf(event.currentTarget);
    if (currentIndex < 0 || buttons.length === 0) return;

    event.preventDefault();
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    const nextButton = buttons[nextIndex];
    nextButton.focus();
    const nextValue = nextButton.dataset.value;
    if (nextValue) onChange(nextValue);
  };

  return (
    <fieldset data-size={size} disabled={disabled} className="grid gap-[var(--ds-spacing-2)]">
      <legend className="font-[family-name:var(--ds-typography-label-font-family)] text-[length:var(--ds-typography-label-font-size-desktop)] font-[var(--ds-typography-label-font-weight)] leading-[var(--ds-typography-label-line-height)] text-[var(--ds-color-text-primary)]">
        {label}
      </legend>
      <div className="flex flex-wrap gap-[var(--ds-spacing-1)] rounded-[var(--ds-component-field-radius)] bg-[var(--ds-color-background-canvas)] p-[var(--ds-spacing-1)]">
        {items.map((item) => {
          const active = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              data-value={item.value}
              disabled={disabled || item.disabled}
              tabIndex={disabled || item.disabled || item.value !== tabStopValue ? -1 : 0}
              className={`min-h-[var(--ds-component-button-min-height)] rounded-[var(--ds-radius-sm)] border-[length:var(--ds-border-width-hairline)] font-[family-name:var(--ds-typography-button-font-family)] font-[var(--ds-typography-button-font-weight)] leading-[var(--ds-typography-button-line-height)] transition-colors duration-[var(--ds-motion-duration-fast)] ease-[var(--ds-motion-easing-standard)] active:border-[var(--ds-color-action-pressed)] active:bg-[var(--ds-color-action-pressed)] active:text-[var(--ds-color-action-on-action)] disabled:cursor-not-allowed disabled:opacity-[var(--ds-interaction-disabled-opacity)] ${sizeClasses[size]} ${
                active
                  ? "border-[var(--ds-color-action-default)] bg-[var(--ds-color-action-default)] text-[var(--ds-color-action-on-action)]"
                  : "border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)]"
              }`}
              onClick={() => onChange(item.value)}
              onKeyDown={handleKeyDown}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

"use client";

import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  onPress?: MouseEventHandler<HTMLButtonElement>;
  children: ReactNode;
};

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--ds-component-button-primary-background-default)] text-[var(--ds-component-button-primary-foreground)] hover:bg-[var(--ds-component-button-primary-background-hover)] active:bg-[var(--ds-component-button-primary-background-pressed)]",
  secondary:
    "border-[length:var(--ds-border-width-hairline)] border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)] active:border-[var(--ds-color-action-pressed)] active:bg-[var(--ds-color-action-pressed)] active:text-[var(--ds-color-action-on-action)]",
  tertiary:
    "text-[var(--ds-color-text-primary)] hover:bg-[var(--ds-color-action-subtle)] active:bg-[var(--ds-interaction-selected-background)]",
  destructive:
    "bg-[var(--ds-color-status-destructive)] text-[var(--ds-color-action-on-action)] hover:bg-[var(--ds-color-status-destructive-strong)]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "gap-[var(--ds-spacing-1)] px-[var(--ds-spacing-3)] py-[var(--ds-spacing-1)] text-[length:var(--ds-typography-body-small-font-size-desktop)]",
  md: "gap-[var(--ds-spacing-2)] px-[var(--ds-spacing-5)] py-[var(--ds-spacing-2)] text-[length:var(--ds-typography-button-font-size-desktop)]",
  lg: "gap-[var(--ds-spacing-2)] px-[var(--ds-spacing-6)] py-[var(--ds-spacing-3)] text-[length:var(--ds-typography-body-large-font-size-desktop)]",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  onClick,
  onPress,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    onPress?.(event);
    onClick?.(event);
  };

  return (
    <button
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      onClick={handleClick}
      className={`inline-flex min-h-[var(--ds-component-button-min-height)] items-center justify-center rounded-[var(--ds-component-button-radius)] font-[family-name:var(--ds-typography-button-font-family)] font-[var(--ds-typography-button-font-weight)] leading-[var(--ds-typography-button-line-height)] tracking-[var(--ds-typography-button-letter-spacing)] transition-colors duration-[var(--ds-motion-duration-fast)] ease-[var(--ds-motion-easing-standard)] disabled:cursor-not-allowed disabled:opacity-[var(--ds-opacity-disabled)] ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="inline-flex min-w-[var(--ds-spacing-4)] justify-center font-[family-name:var(--ds-typography-button-font-family)]"
        >
          …
        </span>
      ) : null}
      {children}
    </button>
  );
}

import type { InputHTMLAttributes, ReactNode } from "react";

export type FieldSize = "sm" | "md" | "lg";

export type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "readOnly"> & {
  label: string;
  description?: ReactNode;
  invalid?: boolean;
  readonly?: boolean;
  loading?: boolean;
  success?: boolean;
  warning?: boolean;
  announce?: boolean;
  size?: FieldSize;
};

type FieldState = "default" | "readonly" | "loading" | "invalid" | "success" | "warning" | "disabled";

const sizeClasses: Record<FieldSize, string> = {
  sm: "px-[var(--ds-spacing-3)] py-[var(--ds-spacing-1)] text-[length:var(--ds-typography-body-small-font-size-desktop)]",
  md: "px-[var(--ds-spacing-4)] py-[var(--ds-spacing-2)] text-[length:var(--ds-typography-body-font-size-desktop)]",
  lg: "px-[var(--ds-spacing-5)] py-[var(--ds-spacing-3)] text-[length:var(--ds-typography-body-large-font-size-desktop)]",
};

const stateClasses: Record<FieldState, string> = {
  default: "border-[var(--ds-component-field-border-default)]",
  readonly: "border-[var(--ds-interaction-readonly-border)]",
  loading: "border-[var(--ds-component-field-border-default)] opacity-[var(--ds-interaction-loading-opacity)]",
  invalid: "border-[var(--ds-component-field-border-invalid)]",
  success: "border-[var(--ds-interaction-success-color)]",
  warning: "border-[var(--ds-interaction-warning-color)]",
  disabled: "border-[var(--ds-component-field-border-default)]",
};

const stateMessages: Partial<Record<FieldState, string>> = {
  loading: "正在检查",
  invalid: "输入内容无效",
  success: "输入有效",
  warning: "请检查输入内容",
};

export function Field({
  label,
  description,
  invalid = false,
  readonly,
  loading = false,
  success = false,
  warning = false,
  announce = true,
  size = "md",
  disabled,
  className = "",
  ...props
}: FieldProps) {
  const {
    "aria-describedby": providedDescribedBy,
    "aria-invalid": providedInvalid,
    ...inputProps
  } = props;
  const resolvedInvalid = invalid || providedInvalid === true || providedInvalid === "true";
  const state: FieldState = resolvedInvalid
    ? "invalid"
    : loading
      ? "loading"
      : disabled
        ? "disabled"
      : warning
        ? "warning"
        : success
          ? "success"
          : readonly
            ? "readonly"
            : "default";
  const message = stateMessages[state];
  const baseId = inputProps.id ?? inputProps.name ?? `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
  const descriptionId = `${baseId}-description`;
  const messageId = `${baseId}-message`;
  const describedBy = [providedDescribedBy, description ? descriptionId : null, message ? messageId : null]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <label
      data-state={state}
      className="grid gap-[var(--ds-spacing-2)] font-[family-name:var(--ds-typography-label-font-family)] text-[length:var(--ds-typography-label-font-size-desktop)] font-[var(--ds-typography-label-font-weight)] leading-[var(--ds-typography-label-line-height)] text-[var(--ds-color-text-primary)]"
    >
      <span>{label}</span>
      <input
        aria-label={label}
        aria-describedby={describedBy}
        aria-invalid={resolvedInvalid || undefined}
        aria-busy={loading || undefined}
        readOnly={readonly}
        disabled={disabled || loading}
        className={`min-h-[var(--ds-component-button-min-height)] rounded-[var(--ds-component-field-radius)] border-[length:var(--ds-border-width-hairline)] bg-[var(--ds-component-field-background)] font-[family-name:var(--ds-typography-body-font-family)] leading-[var(--ds-typography-body-line-height)] text-[var(--ds-component-field-foreground)] transition-colors duration-[var(--ds-motion-duration-fast)] ease-[var(--ds-motion-easing-standard)] placeholder:text-[var(--ds-color-text-muted)] disabled:cursor-not-allowed disabled:opacity-[var(--ds-opacity-disabled)] ${sizeClasses[size]} ${stateClasses[state]} ${className}`}
        {...inputProps}
      />
      {description ? (
        <span
          id={descriptionId}
          className="font-[family-name:var(--ds-typography-helper-text-font-family)] text-[length:var(--ds-typography-helper-text-font-size-desktop)] leading-[var(--ds-typography-helper-text-line-height)] text-[var(--ds-color-text-muted)]"
        >
          {description}
        </span>
      ) : null}
      {message ? (
        <span
          id={messageId}
          role={announce ? (state === "invalid" ? "alert" : "status") : undefined}
          className={`font-[family-name:var(--ds-typography-helper-text-font-family)] text-[length:var(--ds-typography-helper-text-font-size-desktop)] leading-[var(--ds-typography-helper-text-line-height)] ${
            state === "invalid"
              ? "text-[var(--ds-component-field-message-invalid)]"
              : state === "success"
                ? "text-[var(--ds-component-field-message-success)]"
                : state === "warning"
                  ? "text-[var(--ds-component-field-message-warning)]"
                  : "text-[var(--ds-color-text-muted)]"
          }`}
        >
          {message}
        </span>
      ) : null}
    </label>
  );
}

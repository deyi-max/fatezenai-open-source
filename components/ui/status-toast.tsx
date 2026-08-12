type StatusToastProps = {
  message: string;
  tone?: "info" | "success" | "error";
};

const toneClass: Record<NonNullable<StatusToastProps["tone"]>, string> = {
  info: "border-[var(--ds-color-border-default)] text-[var(--ds-color-text-muted)]",
  success: "border-[var(--ds-component-status-success-icon)] bg-[var(--ds-component-status-success-background)] text-[var(--ds-component-status-success-foreground)]",
  error: "border-[var(--ds-component-status-destructive-foreground)] bg-[var(--ds-component-status-destructive-background)] text-[var(--ds-color-status-destructive)]",
};

export function StatusToast({ message, tone = "info" }: StatusToastProps) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-[var(--ds-radius-lg)] border px-4 py-3 text-sm leading-6 ${toneClass[tone]}`}
    >
      {message}
    </p>
  );
}

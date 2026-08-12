import type { HTMLAttributes, ReactNode } from "react";

export type SurfaceTone = "base" | "raised" | "sunken" | "inverse";
export type SurfaceElevation = "base" | "raised" | "overlay" | "modal";

export type SurfaceProps = HTMLAttributes<HTMLElement> & {
  as?: "section" | "div" | "article" | "aside";
  children: ReactNode;
  tone?: SurfaceTone;
  elevation?: SurfaceElevation;
};

const toneClass: Record<SurfaceTone, string> = {
  base: "border-[var(--ds-component-surface-border)] bg-[var(--ds-component-surface-background-default)] text-[var(--ds-color-text-primary)]",
  raised: "border-[var(--ds-component-surface-border)] bg-[var(--ds-component-surface-background-default)] text-[var(--ds-color-text-primary)]",
  sunken: "border-[var(--ds-color-border-default)] bg-[var(--ds-color-background-canvas)] text-[var(--ds-color-text-primary)]",
  inverse: "border-[var(--ds-color-border-inverse)] bg-[var(--ds-component-surface-background-inverse)] text-[var(--ds-color-text-inverse)]",
};

const elevationClass: Record<SurfaceElevation, string> = {
  base: "",
  raised: "shadow-[var(--ds-shadow-sm)]",
  overlay: "shadow-[var(--ds-shadow-md)]",
  modal: "shadow-[var(--ds-shadow-lg)]",
};

export function Surface({
  as = "section",
  tone = "base",
  elevation,
  className = "",
  children,
  ...props
}: SurfaceProps) {
  const Component = as;
  const canonicalElevation = elevation ?? (tone === "raised" ? "raised" : "base");

  return (
    <Component
      data-tone={tone}
      data-elevation={canonicalElevation}
      data-focus-surface={tone === "inverse" ? "dark" : undefined}
      className={`min-w-[var(--ds-spacing-0)] break-words rounded-[var(--ds-radius-sm)] border-[length:var(--ds-border-width-hairline)] p-[var(--ds-spacing-5)] md:p-[var(--ds-spacing-6)] ${toneClass[tone]} ${elevationClass[canonicalElevation]} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}

import type { ReactNode } from "react";

export type PageShellVariant = "standard" | "reading" | "wide";
export type PageShellElement = "main" | "div";
export type PageShellTitleElement = "h1" | "h2" | "h3";

export type PageShellProps = {
  as?: PageShellElement;
  titleAs?: PageShellTitleElement;
  variant?: PageShellVariant;
  eyebrow: string;
  title: string;
  description: string;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
};

const variantClasses: Record<PageShellVariant, string> = {
  standard: "max-w-[var(--ds-layout-container-product)]",
  reading: "max-w-[var(--ds-layout-reading-width)]",
  wide: "max-w-[var(--ds-layout-container-wide)]",
};

export function PageShell({
  as = "main",
  titleAs = "h1",
  variant = "standard",
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  aside,
  children,
}: PageShellProps) {
  const Root = as;
  const Title = titleAs;

  return (
    <Root
      data-variant={variant}
      className={`mx-auto grid gap-[var(--ds-spacing-6)] px-[var(--ds-layout-gutter-mobile)] py-[var(--ds-spacing-6)] md:px-[var(--ds-layout-gutter-desktop)] md:py-[var(--ds-spacing-8)] ${variantClasses[variant]}`}
    >
      <section className="border-[length:var(--ds-border-width-hairline)] border-[var(--ds-color-border-strong)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-primary)]">
        <div className={`grid ${aside ? "lg:grid-cols-2" : ""}`}>
          <div className="grid min-w-[var(--ds-spacing-0)] gap-[var(--ds-spacing-5)] p-[var(--ds-spacing-5)] md:p-[var(--ds-spacing-8)]">
            <p className="font-[family-name:var(--ds-typography-overline-font-family)] text-[length:var(--ds-typography-overline-font-size-desktop)] font-[var(--ds-typography-overline-font-weight)] uppercase leading-[var(--ds-typography-overline-line-height)] tracking-[var(--ds-typography-overline-letter-spacing)] text-[var(--ds-color-text-muted)]">
              {eyebrow}
            </p>
            <Title className="max-w-[var(--ds-layout-judgment-width)] font-[family-name:var(--ds-typography-h1-font-family)] text-[length:var(--ds-typography-h1-font-size-mobile)] font-[var(--ds-typography-h1-font-weight)] leading-[var(--ds-typography-h1-line-height)] tracking-[var(--ds-typography-h1-letter-spacing)] text-[var(--ds-color-text-primary)] md:text-[length:var(--ds-typography-h1-font-size-desktop)]">
              {title}
            </Title>
            <p className="max-w-[var(--ds-layout-reading-width)] font-[family-name:var(--ds-typography-body-font-family)] text-[length:var(--ds-typography-body-font-size-desktop)] leading-[var(--ds-typography-body-line-height)] text-[var(--ds-color-text-muted)]">{description}</p>
            {primaryAction || secondaryAction ? (
              <div className="flex flex-col gap-[var(--ds-spacing-3)] sm:flex-row sm:items-center">
                {primaryAction}
                {secondaryAction}
              </div>
            ) : null}
          </div>
          {aside ? <div className="grid min-h-72 place-items-center border-t border-[var(--ds-color-border-strong)] bg-[var(--ds-color-background-canvas)] p-[var(--ds-spacing-5)] lg:border-l lg:border-t-0">{aside}</div> : null}
        </div>
        <div className="border-t border-[var(--ds-color-border-strong)] p-[var(--ds-spacing-5)] md:p-[var(--ds-spacing-7)]">{children}</div>
      </section>
    </Root>
  );
}

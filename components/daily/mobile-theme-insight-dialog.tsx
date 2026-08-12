"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type MobileThemeInsightDialogProps = {
  title: string;
  children: ReactNode;
};

export function MobileThemeInsightDialog({ title, children }: MobileThemeInsightDialogProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        data-testid="mobile-theme-insight-trigger"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] px-3 py-1 text-xs font-black text-[var(--ds-color-action-default)]"
      >
        <span>主题：{title}</span>
        <span className="text-[10px] font-bold text-[var(--ds-color-text-muted)]">查看依据</span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
        <div className="fixed inset-0 z-[120] md:hidden" role="dialog" aria-modal="true" aria-labelledby="mobile-theme-insight-title" data-testid="mobile-theme-insight-dialog">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--ds-color-overlay-default)]"
            aria-label="关闭主题解释"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-[28px] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
            <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-start justify-between gap-4 border-b border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-4">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--ds-color-action-default)]">Why this signal</p>
                <h2 id="mobile-theme-insight-title" className="mt-1 text-xl font-black leading-tight text-[var(--ds-color-text-primary)]">
                  为什么今天是「{title}」？
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] text-[var(--ds-color-text-muted)]"
                aria-label="关闭"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="grid gap-4 pb-4">{children}</div>
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  );
}

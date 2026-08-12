"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export type AuthDialogState = {
  title: string;
  body: string;
  kind: "message" | "terms" | "signup-sent" | "email-unconfirmed" | "account-exists";
};

type AuthDialogProps = {
  dialog: AuthDialogState;
  children?: ReactNode;
};

export function AuthDialog({ dialog, children }: AuthDialogProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[var(--ds-color-overlay-default)] px-4 py-8"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      aria-describedby="auth-dialog-body"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-6 md:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 hidden size-44 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] sm:block" />
        <div className="relative grid gap-4">
          <div className="grid gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--ds-color-action-default)]">
              Account Notice
            </p>
            <h3 id="auth-dialog-title" className="text-2xl font-bold leading-tight text-[var(--ds-color-text-primary)]">
              {dialog.title}
            </h3>
            <p id="auth-dialog-body" className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
              {dialog.body}
            </p>
          </div>
          {children ? <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">{children}</div> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { AuthDialog, type AuthDialogState } from "@/components/auth/auth-dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function RecoverAccountForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<AuthDialogState | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);

    const response = await fetch("/api/auth/recover-account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const payload = (await response.json()) as {
      ok?: boolean;
      data?: { message?: string };
      error?: { message?: string };
    };

    setBusy(false);
    if (!response.ok || !payload.ok) {
      setDialog({
        title: "账号恢复请求失败",
        body: payload.error?.message ?? "请稍后再试。",
        kind: "message",
      });
      return;
    }

    setDialog({
      title: "账号恢复邮件已处理",
      body: payload.data?.message ?? "如果该邮箱存在，我们会发送账号恢复邮件。",
      kind: "message",
    });
  }

  return (
    <>
      <section className="relative overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5 md:p-7">
        <div className="pointer-events-none absolute -right-16 top-8 hidden size-44 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] sm:block" />
        <div className="relative grid gap-5">
          <div className="grid gap-3 border-b border-[var(--ds-color-border-default)] pb-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-[var(--ds-color-action-default)]">
                <KeyRound size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">
                  Account Recovery
                </p>
                <h2 className="mt-1 text-2xl font-bold leading-tight text-[var(--ds-color-text-primary)]">找回账号</h2>
              </div>
            </div>
            <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
              输入你可能使用过的邮箱。如果该邮箱存在，我们会发送账号恢复邮件；页面不会暴露邮箱是否注册。
            </p>
          </div>

          <form className="grid gap-4" onSubmit={submit} noValidate>
            <Field
              label="邮箱"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              description="为了保护隐私，无论邮箱是否存在，系统都会返回中性提示。"
            />
            <Button type="submit" disabled={busy} className="min-h-12">
              {busy ? "正在发送" : "发送账号恢复邮件"}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--ds-color-border-default)] pt-4 text-sm font-semibold text-[var(--ds-color-text-muted)] [&_a]:transition [&_a:hover]:text-[var(--ds-color-action-default)]">
            <Link href="/login">返回登录</Link>
            <Link href="/register">重新注册</Link>
          </div>
        </div>
      </section>

      {dialog ? (
        <AuthDialog dialog={dialog}>
          <Button type="button" onClick={() => setDialog(null)}>
            我知道了
          </Button>
        </AuthDialog>
      ) : null}
    </>
  );
}

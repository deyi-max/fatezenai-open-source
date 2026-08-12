"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PageShell } from "@/components/ui/page-shell";
import { InlineAlert } from "@/components/ui/inline-alert";
import { formatAuthError } from "@/lib/auth/errors";
import { validateEmail } from "@/lib/auth/validation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

function getSafeNextPath() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/account/continue";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account/continue";
}

export default function ClientAuthCallbackPage() {
  const [status, setStatus] = useState("正在确认登录状态...");
  const [failure, setFailure] = useState(false);
  const [email, setEmail] = useState("");
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    async function finishSignIn() {
      const nextPath = getSafeNextPath();
      const searchParams = new URLSearchParams(window.location.search);
      const explicitAuthError = searchParams.get("auth_error");
      const code = searchParams.get("code");
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const errorDescription = hashParams.get("error_description");

      if (explicitAuthError) {
        setFailure(true);
        setStatus(
          explicitAuthError === "profile_setup_failed"
            ? "账号资料初始化失败，请返回登录页后重试。"
            : "确认链接已失效或已被使用，请重新发送确认邮件。",
        );
        return;
      }

      if (errorDescription) {
        setFailure(true);
        setStatus(`登录失败：${formatAuthError(errorDescription)}`);
        return;
      }

      const supabase = createSupabaseBrowserClient();

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          setFailure(true);
          setStatus(`登录失败：${formatAuthError(error.message)}`);
          return;
        }

        window.location.replace(nextPath);
        return;
      }

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) {
          setFailure(true);
          setStatus(`登录失败：${formatAuthError(error.message)}`);
          return;
        }

        window.location.replace(nextPath);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) {
        window.location.replace(nextPath);
        return;
      }

      setFailure(true);
      setStatus("登录链接没有带回有效凭证。请回到登录页重新发送邮件。");
    }

    void finishSignIn().catch(() => {
      setFailure(true);
      setStatus("登录确认失败，请回到登录页重新发送邮件。");
    });
  }, []);

  async function resendVerification() {
    const emailResult = validateEmail(email);
    if (!emailResult.ok) {
      setResendStatus(emailResult.message);
      return;
    }

    setResending(true);
    setResendStatus(null);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailResult.value, next: "/account/setup" }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setResendStatus(payload?.error?.message ?? "确认邮件发送失败，请稍后再试。");
        return;
      }

      setResendStatus("确认邮件已重新发送。请打开最新邮件，点击「确认邮箱并继续」。");
    } catch {
      setResendStatus("确认邮件发送失败，请稍后再试。");
    } finally {
      setResending(false);
    }
  }

  return (
    <AppShell>
      <PageShell
        eyebrow="Auth Callback"
        title={failure ? "邮箱确认没有完成" : "正在确认你的账号"}
        description={failure ? "确认链接可能已经失效、被重复使用，或没有带回有效凭证。" : "系统正在读取登录凭证并进入你的账号流程。"}
      >
        <InlineAlert
          tone={failure ? "destructive" : "information"}
          title={failure ? "邮箱确认失败" : "正在登录"}
          message={
            <>
              <p>{status}</p>
              <p>{failure
                ? "如果你打开的是旧邮件，请回到最新确认邮件重新点击。确认邮件通常只能使用一次。"
                : "请保持页面打开，完成后会自动进入下一步。"}</p>
            </>
          }
        />
          {failure ? (
          <div className="mt-5 grid gap-4 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5 md:p-6">
              <Field
                label="注册邮箱"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
              {resendStatus ? <p className="text-sm leading-6 text-[var(--ds-color-text-muted)]">{resendStatus}</p> : null}
              <div className="flex flex-wrap gap-3">
                <Button type="button" onClick={resendVerification} disabled={resending}>
                  重新发送确认邮件
                </Button>
                <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--ds-color-text-primary)]">
                  返回登录
                </Link>
              </div>
            </div>
          ) : null}
      </PageShell>
    </AppShell>
  );
}

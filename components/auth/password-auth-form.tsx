"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Mail, ShieldCheck, UserPlus } from "lucide-react";
import { AuthDialog, type AuthDialogState } from "@/components/auth/auth-dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { formatAuthError } from "@/lib/auth/errors";
import { authCallbackUrl, getSafeNextPath as normalizeNextPath } from "@/lib/auth/urls";
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/auth/validation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthMode = "login" | "register" | "forgot" | "reset";

type PasswordAuthFormProps = {
  mode: AuthMode;
  initialDialog?: AuthDialog | null;
};

export type AuthDialog = AuthDialogState;

const termsText =
  "我已阅读并同意 FateZen AI 的服务条款与免责声明，确认所提供信息用于生成个人命理分析与行动时机参考。生成内容不保证现实结果，也不构成法律、医疗、财务、投资或其他专业建议。";

function getSafeNextPath(fallback = "/account/continue") {
  const nextPath = new URLSearchParams(window.location.search).get("next") ?? fallback;
  return normalizeNextPath(nextPath, fallback);
}

export function PasswordAuthForm({ mode, initialDialog = null }: PasswordAuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [dialog, setDialog] = useState<AuthDialog | null>(null);
  const isRegister = mode === "register";
  const isLogin = mode === "login";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const hydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!initialDialog) return undefined;
    const timer = window.setTimeout(() => setDialog(initialDialog), 0);
    return () => window.clearTimeout(timer);
  }, [initialDialog]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);

    try {
      if (mode === "register") {
        await register();
      } else if (mode === "login") {
        await login();
      } else if (mode === "forgot") {
        await sendResetEmail();
      } else {
        await resetPassword();
      }
    } finally {
      setBusy(false);
    }
  }

  function showTermsDialog() {
    setDialog({
      title: "确认服务条款与免责声明",
      body: termsText,
      kind: "terms",
    });
  }

  function showMessageDialog(title: string, body: string) {
    setDialog({ title, body, kind: "message" });
  }

  async function register(termsAccepted = agreed) {
    const emailResult = validateEmail(email);
    if (!emailResult.ok) {
      showMessageDialog("注册信息不完整", emailResult.message);
      return;
    }

    const passwordResult = validatePassword(password, emailResult.value);
    if (!passwordResult.ok) {
      showMessageDialog("密码不符合要求", passwordResult.message);
      return;
    }

    const displayNameResult = validateDisplayName(displayName);
    if (!displayNameResult.ok) {
      showMessageDialog("昵称不符合要求", displayNameResult.message);
      return;
    }

    const confirmationResult = validatePasswordConfirmation(passwordResult.value, confirmPassword);
    if (!confirmationResult.ok) {
      showMessageDialog("确认密码不一致", confirmationResult.message);
      return;
    }

    if (!termsAccepted) {
      showTermsDialog();
      return;
    }

    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: emailResult.value,
        password: passwordResult.value,
        confirmPassword,
        displayName: displayNameResult.value,
        termsAccepted,
        next: getSafeNextPath("/account/setup"),
      }),
    });
    const payload = await response.json();

    if (!response.ok || !payload.ok) {
      const code = payload?.error?.code;
      const message = payload?.error?.message ?? "注册失败，请稍后重试。";
      if (code === "EMAIL_ALREADY_REGISTERED") {
        setDialog({
          title: "邮箱已注册",
          body: message,
          kind: "account-exists",
        });
        return;
      }
      if (code === "EMAIL_UNCONFIRMED") {
        setDialog({
          title: "邮箱尚未验证",
          body: message,
          kind: "email-unconfirmed",
        });
        return;
      }

      showMessageDialog("注册失败", message);
      return;
    }

    setDialog({
      title: "注册邮件已发送",
      body: "注册确认邮件已发送。请打开最新邮件，点击「确认邮箱并继续」后建立命理档案。没有看到邮件时，请检查收件箱、垃圾箱、Gmail 分类标签，或点击重新发送。",
      kind: "signup-sent",
    });
  }

  async function resendSignupEmail() {
    const emailResult = validateEmail(email);
    if (!emailResult.ok) {
      showMessageDialog("请填写邮箱", "请先填写有效邮箱，再重新发送确认邮件。");
      return;
    }

    setBusy(true);
    setStatus(null);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailResult.value,
          next: getSafeNextPath("/account/setup"),
        }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        showMessageDialog("确认邮件发送失败", payload?.error?.message ?? "确认邮件发送失败，请稍后再试。");
        return;
      }

      setDialog({
        title: "确认邮件已重新发送",
        body: "请检查收件箱、垃圾箱和 Gmail 分类标签。确认链接有效期较短，请使用最新一封邮件里的按钮。",
        kind: "message",
      });
    } finally {
      setBusy(false);
    }
  }

  async function acceptTermsAndRegister() {
    setAgreed(true);
    setDialog(null);
    setBusy(true);

    try {
      await register(true);
    } finally {
      setBusy(false);
    }
  }

  function declineTerms() {
    setDialog(null);
    window.close();
    window.setTimeout(() => {
      if (!window.closed) {
        router.replace("/");
      }
    }, 150);
  }

  async function login() {
    const emailResult = validateEmail(email);
    if (!emailResult.ok) {
      showMessageDialog("登录信息不完整", emailResult.message);
      return;
    }

    if (!password) {
      showMessageDialog("请填写密码", "请输入账号密码后再登录。");
      return;
    }

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: emailResult.value,
        password,
        next: getSafeNextPath("/account/continue"),
      }),
    });
    const payload = (await response.json()) as {
      ok?: boolean;
      data?: { next?: string };
      error?: { code?: string; message?: string };
    };

    if (!response.ok || !payload.ok) {
      const code = payload.error?.code;
      if (code === "EMAIL_NOT_CONFIRMED") {
        setDialog({
          title: "邮箱尚未验证",
          body: payload.error?.message ?? "邮箱尚未完成验证，请先点击确认邮件，或重新发送确认邮件。",
          kind: "email-unconfirmed",
        });
        return;
      }

      showMessageDialog("登录失败", payload.error?.message ?? "登录失败，请检查账号信息后重试。");
      return;
    }

    window.location.replace(normalizeNextPath(payload.data?.next, "/account/continue"));
  }

  async function sendResetEmail() {
    const normalizedEmail = email.trim();

    const emailResult = validateEmail(normalizedEmail);
    if (!emailResult.ok) {
      showMessageDialog("找回密码信息不完整", emailResult.message);
      return;
    }

    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailResult.value }),
    });
    const payload = await response.json();

    if (!response.ok || !payload.ok) {
      showMessageDialog("重置邮件发送失败", payload?.error?.message ?? "重置邮件发送失败，请稍后再试。");
      return;
    }

    showMessageDialog("重置密码邮件已发送", "请打开最新邮件，点击「设置新密码」后完成密码重置。确认链接有效期较短，请使用最新一封邮件。");
  }

  async function resetPassword() {
    if (!password) {
      showMessageDialog("请填写新密码", "请设置新的账号密码，密码至少需要 8 位并包含字母和数字。");
      return;
    }

    const passwordResult = validatePassword(password);
    if (!passwordResult.ok) {
      showMessageDialog("新密码不符合要求", passwordResult.message);
      return;
    }

    const confirmationResult = validatePasswordConfirmation(passwordResult.value, confirmPassword);
    if (!confirmationResult.ok) {
      showMessageDialog("确认密码不一致", confirmationResult.message);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password: passwordResult.value });

    if (error) {
      showMessageDialog("密码更新失败", formatAuthError(error.message));
      return;
    }

    await supabase.auth.signOut();
    router.replace("/login?reset=success");
  }

  async function startGoogleOAuth() {
    setBusy(true);
    setStatus(null);

    const supabase = createSupabaseBrowserClient();
    const nextPath = getSafeNextPath(isRegister ? "/account/setup" : "/account/continue");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: authCallbackUrl(nextPath),
        queryParams: {
          prompt: "select_account",
        },
      },
    });

    if (error) {
      setDialog({
        title: "Google 登录失败",
        body: formatAuthError(error.message),
        kind: "message",
      });
      setBusy(false);
      return;
    }
  }

  return (
    <>
      <section className="relative overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5 md:p-7">
        <div className="pointer-events-none absolute -right-16 top-8 hidden size-44 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] sm:block" />
        <div className="relative grid gap-5">
          <div className="grid gap-3 border-b border-[var(--ds-color-border-default)] pb-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] text-[var(--ds-color-action-default)]">
                <ShieldCheck size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">
                  账号安全
                </p>
                <h2 className="mt-1 text-2xl font-bold leading-tight text-[var(--ds-color-text-primary)]">
                  {isRegister ? "创建账号" : isLogin ? "登录账号" : isForgot ? "找回密码" : "设置新密码"}
                </h2>
              </div>
            </div>
            <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
              {isRegister
                ? "注册后可以保存你的命理档案、Today 判断和历史记录。"
                : isLogin
                  ? "使用邮箱和密码登录，继续查看你的 Today 和基础命盘。"
                  : isForgot
                    ? "输入注册邮箱，我们会发送密码重置链接。"
                    : "请输入新密码，完成后会回到账号流程。"}
            </p>
          </div>

          <div className="mx-auto grid w-full max-w-[520px] gap-4">
            <form className="grid gap-4" onSubmit={submit} noValidate>
              {!isReset ? (
                <Field
                  label="邮箱"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              ) : null}

              {!isForgot ? (
                <Field
                  label={isReset ? "新密码" : "密码"}
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="至少 8 位，包含字母和数字"
                />
              ) : null}

              {isRegister || isReset ? (
                <Field
                  label={isReset ? "确认新密码" : "确认密码"}
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="再次输入密码"
                />
              ) : null}

              {isRegister ? (
                <Field
                  label="昵称"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="请输入昵称"
                  maxLength={20}
                  description="昵称仅用于展示，不作为登录凭证。"
                />
              ) : null}

              {isRegister ? (
                <label className="flex items-start gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 text-sm leading-6 text-[var(--ds-color-text-muted)]">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 accent-[var(--ds-color-action-default)]"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                  />
                  <span>{termsText}</span>
                </label>
              ) : null}

              <Button type="submit" disabled={!hydrated || busy} className="min-h-12 gap-2">
                {isRegister ? <UserPlus size={16} /> : <Mail size={16} />}
                {isRegister ? "注册账号" : isLogin ? "登录" : isForgot ? "发送重置邮件" : "更新密码"}
              </Button>
            </form>

            {isLogin || isRegister ? (
              <div className="grid gap-3 pt-1">
                <div className="flex items-center gap-3 text-xs font-semibold text-[var(--ds-color-text-muted)]">
                  <span className="h-px flex-1 bg-[var(--ds-color-border-default)]" />
                  <span>或使用 Google 继续</span>
                  <span className="h-px flex-1 bg-[var(--ds-color-border-default)]" />
                </div>

                <button
                  type="button"
                  onClick={startGoogleOAuth}
                  disabled={!hydrated || busy}
                  className="grid min-h-12 w-full place-items-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-5 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:border-[var(--ds-color-action-default)] hover:bg-[var(--ds-color-surface-default)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="flex items-center justify-center gap-3">
                    <GoogleLogo />
                    {isRegister ? "使用 Google 账号注册" : "使用 Google 账号登录"}
                  </span>
                </button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--ds-color-border-default)] pt-4 text-sm font-semibold text-[var(--ds-color-text-muted)] [&_a]:transition [&_a:hover]:text-[var(--ds-color-action-default)]">
              {isLogin ? (
                <>
                  <Link href="/register">没有账号，去注册</Link>
                  <Link href="/forgot-password">忘记密码</Link>
                  <Link href="/recover-account">找回账号</Link>
                </>
              ) : null}
              {isRegister || isForgot || isReset ? <Link href="/login">返回登录</Link> : null}
            </div>

            {status ? <p className="text-sm leading-6 text-[var(--ds-color-text-muted)]">{status}</p> : null}
          </div>
        </div>
      </section>

      {dialog ? (
        <AuthDialog dialog={dialog}>
          {dialog.kind === "terms" ? (
            <>
              <Button type="button" variant="secondary" onClick={declineTerms}>
                不同意
              </Button>
              <Button type="button" onClick={acceptTermsAndRegister} disabled={busy}>
                同意并注册
              </Button>
            </>
          ) : dialog.kind === "signup-sent" ? (
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>
                我知道了
              </Button>
              <Button type="button" onClick={resendSignupEmail} disabled={busy}>
                重新发送确认邮件
              </Button>
            </>
          ) : dialog.kind === "email-unconfirmed" ? (
            <>
              <Button type="button" variant="secondary" onClick={() => router.push("/login")}>
                去登录
              </Button>
              <Button type="button" onClick={resendSignupEmail} disabled={busy}>
                重新发送确认邮件
              </Button>
            </>
          ) : dialog.kind === "account-exists" ? (
            <>
              <Button type="button" variant="secondary" onClick={() => router.push("/forgot-password")}>
                找回密码
              </Button>
              <Button type="button" onClick={() => router.push("/login")}>
                去登录
              </Button>
            </>
          ) : (
            <Button type="button" onClick={() => setDialog(null)}>
              我知道了
            </Button>
          )}
        </AuthDialog>
      ) : null}
    </>
  );
}

function GoogleLogo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0 text-[var(--ds-color-icon-default)]"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="currentColor"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="currentColor"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="currentColor"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

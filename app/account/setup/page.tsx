"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { BirthProfileForm } from "@/components/onboarding/birth-profile-form";
import { Button } from "@/components/ui/button";
import { TimingWindowMark } from "@/components/ui/timing-window-mark";
import { ElementBalance } from "@/components/ui/element-balance";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Surface } from "@/components/ui/surface";

export default function AccountSetupPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [emailConfirmedAt, setEmailConfirmedAt] = useState<string | null>(null);
  const [hasBirthProfile, setHasBirthProfile] = useState(false);
  const [hasNatalChart, setHasNatalChart] = useState(false);
  const [status, setStatus] = useState("正在确认账号状态...");
  const [checking, setChecking] = useState(true);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAccountState() {
      const response = await fetch("/api/account/me", { cache: "no-store" });
      const payload = (await response.json()) as {
        ok?: boolean;
        data?: {
          user?: { email?: string | null; emailConfirmedAt?: string | null };
          hasBirthProfile?: boolean;
          hasNatalChart?: boolean;
        };
        error?: { message?: string };
      };

      if (!active) return;

      if (!response.ok || !payload.ok || !payload.data?.user) {
        setStatus(payload.error?.message ?? "没有检测到登录状态，请先注册或登录。");
        setChecking(false);
        return;
      }

      setEmail(payload.data.user.email ?? null);
      setEmailConfirmedAt(payload.data.user.emailConfirmedAt ?? null);
      setHasBirthProfile(Boolean(payload.data.hasBirthProfile));
      setHasNatalChart(Boolean(payload.data.hasNatalChart));
      setStatus("");
      setChecking(false);
    }

    void loadAccountState().catch(() => {
      if (!active) return;
      setStatus("账号状态读取失败，请稍后重试。");
      setChecking(false);
    });

    return () => {
      active = false;
    };
  }, []);

  async function resendConfirmationEmail() {
    setResendingConfirmation(true);
    setResendStatus(null);

    try {
      const response = await fetch("/api/auth/resend-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };

      if (!response.ok || !payload.ok) {
        setResendStatus(payload.error?.message ?? "确认邮件发送失败，请稍后再试。");
        return;
      }

      setResendStatus("确认邮件已重新发送，请检查收件箱、垃圾箱和 Gmail 分类标签。");
    } catch {
      setResendStatus("确认邮件发送失败，请稍后再试。");
    } finally {
      setResendingConfirmation(false);
    }
  }

  const setupPanel = (() => {
    if (checking) {
      return (
        <InlineAlert
          tone="information"
          title="正在确认账号状态"
          message={status}
          size="sm"
        />
      );
    }

    if (!email) {
      return (
        <InlineAlert
          tone="warning"
          title="先登录，再建立命理档案"
          message={status}
          size="sm"
          action={
            <Link
              href="/login"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-5 py-2 text-sm font-bold text-white transition hover:bg-[var(--ds-color-action-hover)] sm:w-auto"
            >
              去注册/登录
            </Link>
          }
        />
      );
    }

    if (!emailConfirmedAt) {
      return (
        <InlineAlert
          tone="warning"
          title="请先确认邮箱"
          message={
            <>
              <p>当前账号：{email}。请打开注册邮件，点击确认链接后再建立正式命理档案。</p>
              {resendStatus ? <p>{resendStatus}</p> : null}
            </>
          }
          size="sm"
          action={
            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={resendConfirmationEmail} disabled={resendingConfirmation}>
                重新发送确认邮件
              </Button>
              <Link
                href="/login"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-5 py-2 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:bg-[var(--ds-color-action-subtle)] sm:w-auto"
              >
                返回登录
              </Link>
            </div>
          }
        />
      );
    }

    if (hasNatalChart) {
      return <CompletedSetupPanel email={email} title="你的基础命盘已经建立" href="/daily" label="打开 Today" />;
    }

    if (hasBirthProfile) {
      return <CompletedSetupPanel email={email} title="出生档案已保存" href="/chart?generate=1" label="生成基础命盘" />;
    }

    return <BirthProfileForm />;
  })();
  const hero = getSetupHero({
    checking,
    email,
    emailConfirmedAt,
    hasBirthProfile,
    hasNatalChart,
  });

  return (
    <AppShell>
      <main className="mx-auto grid max-w-[var(--ds-layout-container-product)] gap-8 px-5 py-8 md:px-10 md:py-12">
        <section className="relative overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-6 md:p-10">
          <div className="pointer-events-none absolute left-[38%] top-10 hidden opacity-70 xl:block">
            <TimingWindowMark sizeClassName="h-56 w-72" />
          </div>
          <div className="relative z-10 grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
            <section className="grid gap-6 pt-2">
              <div className="grid gap-4">
                <p className="text-xs font-bold uppercase tracking-[0.28em] text-[var(--ds-color-action-default)]">
                  {hero.eyebrow}
                </p>
                <h1 className="max-w-2xl text-4xl font-bold leading-[1.02] tracking-normal text-[var(--ds-color-text-primary)] md:text-6xl">
                  {hero.title}
                </h1>
                <p className="max-w-2xl text-base leading-8 text-[var(--ds-color-text-muted)]">
                  {hero.description}
                </p>
              </div>
              <div className="grid gap-4 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5">
                <div>
                  <p className="text-sm font-bold text-[var(--ds-color-text-primary)]">即将生成的结构</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--ds-color-text-muted)]">
                    系统会把出生地、经纬度、时区和真太阳时校正一起保存为你的基础命理档案。
                  </p>
                </div>
                <ElementBalance />
              </div>
            </section>

            {setupPanel}
          </div>
        </section>
      </main>
    </AppShell>
  );
}

function getSetupHero({
  checking,
  email,
  emailConfirmedAt,
  hasBirthProfile,
  hasNatalChart,
}: {
  checking: boolean;
  email: string | null;
  emailConfirmedAt: string | null;
  hasBirthProfile: boolean;
  hasNatalChart: boolean;
}) {
  if (checking) {
    return {
      eyebrow: "账号确认",
      title: "正在确认你的账号状态",
      description: "系统会先确认登录状态和邮箱验证状态，再开放正式命理档案保存流程。",
    };
  }

  if (!email) {
    return {
      eyebrow: "账号确认",
      title: "先登录，再建立你的命理档案",
      description: "出生信息、基础命盘和 Today 记录都必须绑定到账号后才能保存。",
    };
  }

  if (!emailConfirmedAt) {
    return {
      eyebrow: "邮箱确认",
      title: "邮箱尚未确认，暂不能建立命理档案",
      description: "请先打开注册邮件完成确认。确认后，出生信息和命盘才会正式保存到你的账号下。",
    };
  }

  if (hasNatalChart) {
    return {
      eyebrow: "档案完成",
      title: "你的基础命盘已经建立",
      description: "现在可以查看基础命盘和 Today，相关记录都会绑定在当前账号下。",
    };
  }

  if (hasBirthProfile) {
    return {
      eyebrow: "档案确认",
      title: "出生档案已保存，下一步生成基础命盘",
      description: "系统已经保存出生信息，接下来会用本地命理引擎生成八字和紫微基础结构。",
    };
  }

  return {
    eyebrow: "账号确认",
    title: "账号已确认，下一步建立你的命理档案",
    description: "你已经完成账号注册或登录。现在填写出生信息，系统会把命理档案保存到当前账号下。",
  };
}

function CompletedSetupPanel({
  email,
  title,
  href,
  label,
}: {
  email: string;
  title: string;
  href: string;
  label: string;
}) {
  return (
    <Surface className="grid gap-5" elevation="overlay" tone="base">
      <div className="grid gap-2">
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">第 2 步</p>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">当前账号：{email}</p>
      </div>
      <Link
        href={href}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-5 py-2 text-sm font-bold text-white transition hover:bg-[var(--ds-color-action-hover)] sm:w-auto"
      >
        {label}
      </Link>
    </Surface>
  );
}

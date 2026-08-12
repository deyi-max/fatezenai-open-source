"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthDialog, type AuthDialogState } from "@/components/auth/auth-dialog";
import { SiteFooter } from "@/components/navigation/site-footer";
import { TimeZoneSelect } from "@/components/onboarding/time-zone-select";
import { Button } from "@/components/ui/button";
import { ElementBalance } from "@/components/ui/element-balance";
import { Field } from "@/components/ui/field";
import { PageShell } from "@/components/ui/page-shell";
import { Surface } from "@/components/ui/surface";

type AccountPayload = {
  user: { email?: string | null; emailConfirmedAt?: string | null };
  profile: {
    display_name: string | null;
    timezone: string;
    locale: string;
    onboarding_status: string;
  };
  birthProfile: {
    birth_date: string;
    birth_time: string | null;
    birth_time_unknown: boolean;
    birth_place: string;
    birth_place_formatted?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    timezone: string;
    focus_area: string;
  } | null;
  hasBirthProfile: boolean;
  hasNatalChart: boolean;
};

export function AccountDashboard() {
  const router = useRouter();
  const [account, setAccount] = useState<AccountPayload | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Shanghai");
  const [status, setStatus] = useState("正在读取账号资料...");
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<AuthDialogState | null>(null);

  useEffect(() => {
    async function loadAccount() {
      const response = await fetch("/api/account/me");
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (!response.ok) {
        setStatus("账号资料读取失败。");
        return;
      }

      const payload = (await response.json()) as { ok: true; data: AccountPayload };
      setAccount(payload.data);
      setDisplayName(payload.data.profile.display_name ?? "");
      setTimezone(payload.data.profile.timezone ?? "Asia/Shanghai");
      setStatus("");
    }

    void loadAccount().catch(() => setStatus("账号资料读取失败。"));
  }, [router]);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");

    const response = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, timezone, locale: "zh-CN" }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: { message?: string } };
      setStatus(payload.error?.message ?? "保存失败");
      setBusy(false);
      return;
    }

    setStatus("账号资料已保存。");
    setBusy(false);
  }

  async function signOut() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error("退出登录失败");
      router.replace("/login");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "退出登录失败");
      setBusy(false);
    }
  }

  async function resendConfirmationEmail() {
    setResendBusy(true);
    setResendStatus(null);
    try {
      const response = await fetch("/api/auth/resend-confirmation", { method: "POST" });
      const payload = (await response.json()) as { ok: boolean; error?: { message?: string } };
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message ?? "确认邮件发送失败，请稍后再试。");
      setResendStatus("确认邮件已重新发送，请检查收件箱和垃圾箱。");
    } catch (error) {
      setResendStatus(error instanceof Error ? error.message : "确认邮件发送失败，请稍后再试。");
    } finally {
      setResendBusy(false);
    }
  }

  async function deleteAccountData() {
    setDeleteBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/account/delete", { method: "DELETE" });
      const payload = (await response.json()) as { ok: boolean; error?: { message?: string } };
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message ?? "账号数据删除失败，请稍后重试。");
      router.replace("/register");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "账号数据删除失败，请稍后重试。");
      setDeleteBusy(false);
      setDeleteDialog(null);
    }
  }

  if (account && !account.user.emailConfirmedAt) {
    return (
      <PageShell
        eyebrow="Account"
        title="请先确认邮箱"
        description={`当前账号：${account.user.email ?? "读取中"}。确认后，出生档案、基础命盘和 Today 才会正式绑定到这个账号。`}
      >
        <Surface className="grid gap-5" elevation="overlay" tone="base">
          <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">请打开注册邮件并点击确认链接。如果没有收到，可以重新发送。</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" disabled={resendBusy} onClick={resendConfirmationEmail}>
              {resendBusy ? "正在发送" : "重新发送确认邮件"}
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={signOut}>返回登录</Button>
          </div>
          {resendStatus ? <p className="text-sm text-[var(--ds-color-text-muted)]">{resendStatus}</p> : null}
        </Surface>
        <SiteFooter />
      </PageShell>
    );
  }

  const chartStatus = account?.hasNatalChart
    ? "基础命盘已建立"
    : account?.hasBirthProfile
      ? "已建立档案，待生成命盘"
      : "尚未建立档案";

  return (
    <PageShell
      eyebrow="Account"
      title="管理你的 FateZen AI 账号"
      description={`当前账号：${account?.user.email ?? "读取中"}。这里管理个人资料、出生信息、语言和账户默认时区。`}
      primaryAction={<Link href="/daily" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)]">查看 Today</Link>}
      secondaryAction={<Link href="/account/setup" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] px-6 py-2 text-sm font-bold">管理出生信息</Link>}
      aside={<div className="grid gap-4 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5"><p className="text-sm font-bold">个人结构基础</p><ElementBalance /></div>}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <section className="grid gap-6">
          <Surface className="grid gap-5" elevation="overlay" tone="base">
            <div>
              <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">账号概览</p>
              <h2 className="mt-1 text-2xl font-bold">当前产品状态</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <AccountMetric label="Today" value={account?.hasNatalChart ? "可生成个人判断" : "需要先完成基础命盘"} />
              <AccountMetric label="基础命盘" value={chartStatus} />
              <AccountMetric label="历史记录" value="有限历史记录，V1 免费" />
              <AccountMetric label="账户默认时区" value={account?.profile.timezone ?? timezone} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <AccountQuickLink href="/daily" title="Today" description="查看当天总体行动节奏。" />
              <AccountQuickLink href="/chart" title="基础命盘" description="查看个人结构和计算依据。" />
              <AccountQuickLink href="/account/setup" title="出生信息" description="管理出生地点、时间和校正信息。" />
            </div>
          </Surface>

          <Surface className="grid gap-5" elevation="overlay" tone="base">
            <div>
              <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">账号资料</p>
              <h2 className="mt-1 text-2xl font-bold">显示与时区</h2>
            </div>
            <form className="grid gap-4" onSubmit={saveProfile}>
              <Field label="昵称" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="用于账号展示" maxLength={60} />
              <TimeZoneSelect label="账户默认时区" value={timezone} onChange={setTimezone} />
              <p className="text-xs leading-6 text-[var(--ds-color-text-muted)]">Today 默认使用账户时区。出生地点时区只用于命盘计算，不能替代当前行动时区。</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="submit" disabled={busy}>保存账号资料</Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={signOut}>退出登录</Button>
              </div>
            </form>
            {status ? <p className="text-sm text-[var(--ds-color-text-muted)]">{status}</p> : null}
          </Surface>

          <Surface className="grid gap-4 border-[var(--ds-color-status-destructive)]" elevation="overlay" tone="base">
            <div>
              <p className="text-sm font-semibold text-[var(--ds-color-status-destructive)]">数据与安全</p>
              <h2 className="mt-1 text-2xl font-bold">管理账号数据</h2>
              <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">删除后会清理当前账号、出生档案、基础命盘和 Today 记录。此操作不可恢复。</p>
            </div>
            <Button type="button" variant="destructive" disabled={deleteBusy} onClick={() => setDeleteDialog({ title: "确认删除账号数据", body: "此操作会永久删除当前账号及其出生档案、命盘和 Today 记录。删除后无法恢复。", kind: "message" })}>
              删除账号和全部数据
            </Button>
          </Surface>
        </section>

        <Surface className="grid h-fit gap-4" elevation="overlay" tone="base">
          <div>
            <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">出生档案</p>
            <h2 className="mt-1 text-2xl font-bold">{account?.hasBirthProfile ? "已建立基础档案" : "尚未建立档案"}</h2>
          </div>
          {account?.birthProfile ? (
            <div className="grid gap-3">
              <AccountMetric label="出生日期" value={account.birthProfile.birth_date} />
              <AccountMetric label="出生时间" value={account.birthProfile.birth_time_unknown ? "不确定" : account.birthProfile.birth_time ?? "未记录"} />
              <AccountMetric label="出生地" value={account.birthProfile.birth_place_formatted ?? account.birthProfile.birth_place} />
              <AccountMetric label="出生地时区" value={account.birthProfile.timezone} />
            </div>
          ) : <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">完成出生信息后才能生成基础命盘和个人 Today。</p>}
          <div className="grid gap-3">
            <Link href="/account/setup" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-5 text-sm font-bold text-white">{account?.hasBirthProfile ? "更新出生信息" : "填写出生信息"}</Link>
            <Link href="/chart" className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] px-5 text-sm font-bold">查看基础命盘</Link>
          </div>
        </Surface>
      </div>

      {deleteDialog ? (
        <AuthDialog dialog={deleteDialog}>
          <Button type="button" variant="secondary" disabled={deleteBusy} onClick={() => setDeleteDialog(null)}>取消</Button>
          <Button type="button" variant="destructive" disabled={deleteBusy} onClick={deleteAccountData}>{deleteBusy ? "正在删除" : "确认删除"}</Button>
        </AuthDialog>
      ) : null}
      <SiteFooter />
    </PageShell>
  );
}

function AccountMetric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3"><p className="text-xs font-semibold text-[var(--ds-color-action-default)]">{label}</p><p className="mt-1 break-words text-sm font-bold leading-6">{value}</p></div>;
}

function AccountQuickLink({ href, title, description }: { href: string; title: string; description: string }) {
  return <Link href={href} className="grid min-h-28 gap-2 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4"><span className="text-sm font-bold">{title}</span><span className="text-xs leading-5 text-[var(--ds-color-text-muted)]">{description}</span></Link>;
}

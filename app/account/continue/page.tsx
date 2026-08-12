"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageShell } from "@/components/ui/page-shell";
import { InlineAlert } from "@/components/ui/inline-alert";

export default function AccountContinuePage() {
  const router = useRouter();
  const [status, setStatus] = useState("正在确认账号资料...");

  useEffect(() => {
    async function routeAccount() {
      const response = await fetch("/api/account/me");
      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        setStatus("账号资料读取失败，请稍后重试。");
        return;
      }

      const payload = (await response.json()) as {
        ok: true;
        data: { hasBirthProfile: boolean; hasNatalChart: boolean };
      };

      router.replace(!payload.data.hasBirthProfile ? "/account/setup" : "/account");
    }

    void routeAccount().catch(() => {
      setStatus("账号状态确认失败，请稍后重试。");
    });
  }, [router]);

  return (
    <AppShell>
      <PageShell
        eyebrow="Account"
        title="正在进入你的账号"
        description="系统正在确认是否已经建立命理档案，并会自动带你进入正确页面。"
      >
        <InlineAlert
          tone={status.includes("失败") ? "destructive" : "information"}
          title={status.includes("失败") ? "账号状态读取失败" : "正在确认账号资料"}
          message={status}
        />
      </PageShell>
    </AppShell>
  );
}

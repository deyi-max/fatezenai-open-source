"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { InlineAlert } from "@/components/ui/inline-alert";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell>
      <PageShell
        eyebrow="Error"
        title="页面暂时无法完成读取"
        description="这通常是网络、会话或服务端状态短暂异常。你可以先重试，如果仍然失败，再回到账号重新进入对应模块。"
      >
        <InlineAlert
          tone="destructive"
          title="读取失败"
          message={
            <>
              <p>{error.message || "系统暂时无法展示这个页面。"}</p>
              <p>{error.digest ? `错误编号：${error.digest}` : "如果重复出现，请记录当前页面路径和操作步骤。"}</p>
            </>
          }
          action={
            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={reset}>重新读取</Button>
              <Link
                href="/account"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:bg-[var(--ds-color-action-subtle)]"
              >
                回到账号
              </Link>
            </div>
          }
        />
      </PageShell>
    </AppShell>
  );
}

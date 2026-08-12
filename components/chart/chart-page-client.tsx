"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChartLoading } from "@/components/chart/chart-loading";
import { NatalChartView } from "@/components/chart/natal-chart-view";
import { TimingWindowMark } from "@/components/ui/timing-window-mark";
import { PageShell } from "@/components/ui/page-shell";
import { InlineAlert } from "@/components/ui/inline-alert";
import type { NatalChart } from "@/lib/fortune/types";

type ApiPayload =
  | { ok: true; data: { chart: NatalChart; created?: boolean } }
  | { ok: false; error: { code: string; message: string } };

export function ChartPageClient() {
  const [chart, setChart] = useState<NatalChart | null>(null);
  const [status, setStatus] = useState("正在读取基础命盘...");
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadChart() {
      setError(null);
      const current = await fetch("/api/charts/me", { cache: "no-store" });
      const currentPayload = (await current.json()) as ApiPayload;

      if (!active) return;

      if (currentPayload.ok) {
        setChart(currentPayload.data.chart);
        setStatus("");
        return;
      }

      if (currentPayload.error.code === "CHART_NOT_FOUND") {
        setStatus("正在生成基础命盘...");
        const generated = await fetch("/api/charts/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ force: false }),
        });
        const generatedPayload = (await generated.json()) as ApiPayload;

        if (!active) return;

        if (generatedPayload.ok) {
          setChart(generatedPayload.data.chart);
          setStatus("");
          return;
        }

        setError(generatedPayload.error);
        setStatus("");
        return;
      }

      setError(currentPayload.error);
      setStatus("");
    }

    void loadChart().catch((loadError) => {
      if (!active) return;
      setError({
        code: "CLIENT_ERROR",
        message: loadError instanceof Error ? loadError.message : "基础命盘读取失败",
      });
      setStatus("");
    });

    return () => {
      active = false;
    };
  }, []);

  if (chart) {
    return <NatalChartView chart={chart} />;
  }

  if (status) {
    return (
      <PageShell
        eyebrow="Natal Chart"
        title={status}
        description="系统正在读取出生档案、真太阳时校正结果、八字结构和紫微基础盘。"
        aside={<TimingWindowMark sizeClassName="h-56 w-72" />}
      >
        <ChartLoading message={status} />
      </PageShell>
    );
  }

  return (
    <PageShell
      eyebrow="Natal Chart"
      title="暂时无法生成命盘"
      description={error?.message ?? "请先确认已经登录，并完成出生信息填写。"}
      aside={<TimingWindowMark sizeClassName="h-56 w-72" />}
      primaryAction={
          <Link
            href={error?.code === "UNAUTHORIZED" ? "/login" : "/account/setup"}
            className="inline-flex min-h-12 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-color-action-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
          >
            {error?.code === "UNAUTHORIZED" ? "去登录" : "填写出生信息"}
          </Link>
      }
      secondaryAction={
          <Link
            href="/account"
            className="inline-flex min-h-12 items-center justify-center rounded-[var(--ds-radius-sm)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-6 py-2 text-sm font-bold text-[var(--ds-color-text-primary)] transition hover:bg-[var(--ds-color-action-subtle)]"
          >
            返回账号中心
          </Link>
      }
    >
      <InlineAlert
        tone={error?.code === "UNAUTHORIZED" ? "warning" : "destructive"}
        title={error?.code === "UNAUTHORIZED" ? "需要先登录账号" : "命盘暂时无法生成"}
        message={
          <>
            <p>
              {error?.message ??
                "请确认已经完成出生日期、出生时间、出生地和出生地时区设置。系统会基于这些信息生成八字、紫微、五行、十神和真太阳时校正结果。"}
            </p>
            <p>命盘页会展示八字、紫微、五行、十神、出生地经纬度、出生地时区和真太阳时校正结果。</p>
          </>
        }
      />
    </PageShell>
  );
}

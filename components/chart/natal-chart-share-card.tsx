"use client";

import { useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";
import type { NatalChart } from "@/lib/fortune/types";

export function NatalChartShareCard({ chart }: { chart: NatalChart }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const primaryStrength = chart.userFacingZh.strengths[0] ?? "适合把优势转成稳定行动";
  const primaryPitfall = chart.userFacingZh.pitfalls[0] ?? "避免在节律不稳时做过度判断";
  const shareText = [
    "我的 FateZen AI 基础命盘",
    `${chart.bazi.dayMaster.stem}日主 · ${chart.ziwei.mingGong}命宫`,
    `年度主题：${chart.userFacingZh.currentYearBrief.theme}`,
    `优势：${primaryStrength}`,
    `提醒：${primaryPitfall}`,
    "查看你的个人命理决策助手：fatezenai.com",
  ].join("\n");

  async function saveImage() {
    if (!cardRef.current) return;
    try {
      const backgroundColor = getComputedStyle(document.documentElement)
        .getPropertyValue("--ds-color-surface-default")
        .trim();
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor,
      });
      const link = document.createElement("a");
      link.download = "fatezenai-natal-chart.png";
      link.href = dataUrl;
      link.click();
      setStatus({ tone: "success", message: "分享图片已生成。" });
    } catch {
      setStatus({ tone: "error", message: "图片生成失败，请稍后重试。" });
    }
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(shareText);
      setStatus({ tone: "success", message: "分享文案已复制。" });
    } catch {
      setStatus({ tone: "error", message: "复制失败，请稍后重试。" });
    }
  }

  return (
    <Surface className="grid gap-5 lg:grid-cols-[0.72fr_0.5fr] lg:items-start" elevation="overlay" tone="base">
      <div className="grid gap-5">
      <div>
        <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">分享命盘</p>
        <h2 className="mt-2 text-xl font-bold">生成不含出生信息的分享卡</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">
          分享卡只展示命盘摘要、日主、命宫、优势和提醒，不包含出生日期、出生时间或出生地点。
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button type="button" variant="secondary" onClick={saveImage} className="gap-2">
          <Download size={16} aria-hidden="true" />
          保存图片
        </Button>
        <Button type="button" variant="secondary" onClick={copyText} className="gap-2">
          <Copy size={16} aria-hidden="true" />
          复制文案
        </Button>
      </div>
      {status ? (
        <p
          role="status"
          className={`text-sm font-semibold ${
            status.tone === "error"
              ? "text-[var(--ds-color-status-destructive)]"
              : "text-[var(--ds-color-action-default)]"
          }`}
        >
          {status.message}
        </p>
      ) : null}
      </div>

      <div ref={cardRef} className="mx-auto grid aspect-[4/5] w-full max-w-[420px] min-w-0 grid-cols-1 gap-4 rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-5">
        <div>
          <p className="text-sm font-bold text-[var(--ds-color-action-default)]">FateZen AI</p>
          <p className="mt-1 text-xs text-[var(--ds-color-text-muted)]">个人基础命盘摘要</p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 self-center">
          <div>
            <p className="text-xs font-semibold text-[var(--ds-color-action-default)]">关键结构</p>
            <h3 className="mt-2 text-3xl font-bold leading-tight">
              {chart.bazi.dayMaster.stem}日主 · {chart.ziwei.mingGong}命宫
            </h3>
          </div>
          <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">{chart.userFacingZh.summary}</p>
          <div className="grid gap-2 text-sm leading-7">
            <p>
              <span className="font-semibold text-[var(--ds-color-action-default)]">优势：</span>
              {primaryStrength}
            </p>
            <p>
              <span className="font-semibold text-[var(--ds-color-status-destructive)]">提醒：</span>
              {primaryPitfall}
            </p>
          </div>
        </div>

        <p className="self-end text-xs text-[var(--ds-color-text-muted)]">fatezenai.com</p>
      </div>
    </Surface>
  );
}

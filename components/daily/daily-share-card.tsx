"use client";

import { useRef, useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import { toPng } from "html-to-image";
import type { AccountDailyReading } from "@/lib/readings/types";

type ShareCardTemplate = "jade_mist_v1";

type ServerShareCardPayload = {
  downloadUrl: string;
  imageUrl: string;
  shareText: string;
  mimeType: string;
  format: "png" | "jpeg";
  metadata: {
    privacyLevel?: "safe_public";
    includedSections?: string[];
    source?: string;
    template?: ShareCardTemplate;
  };
};

type ServerShareCardResponse =
  | { ok: true; data: ServerShareCardPayload }
  | { ok: false; error: { message: string } };

export function DailyShareCard({ reading }: { reading: AccountDailyReading }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("");
  const [serverShareCard, setServerShareCard] = useState<ServerShareCardPayload | null>(null);
  const shareData = buildShareData(reading);
  const modeCopy = getLocalShareModeCopy(shareData.dateMode);
  const currentShareText = serverShareCard?.shareText ?? shareData.text;

  async function renderPng() {
    if (!cardRef.current) throw new Error("长图内容还没有准备好");
    const backgroundColor = getComputedStyle(document.documentElement)
      .getPropertyValue("--ds-color-background-canvas")
      .trim();
    if (!backgroundColor) throw new Error("分享长图背景 Token 尚未加载");
    return toPng(cardRef.current, {
      pixelRatio: 2,
      backgroundColor,
      cacheBust: true,
    });
  }

  async function fetchServerShareCard(format: "png" | "jpeg" = "png") {
    const response = await fetch("/api/readings/daily/share-card", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: reading.readingDate,
        template: "jade_mist_v1",
        format,
      }),
    });
    const payload = (await response.json()) as ServerShareCardResponse;

    if (!response.ok || !payload.ok) {
      throw new Error(payload.ok ? "服务端长图生成失败" : payload.error.message);
    }

    setServerShareCard(payload.data);
    return payload.data;
  }

  async function downloadImage(format: "png" | "jpeg") {
    try {
      setStatus("正在生成安全分享长图...");
      const serverCard = await fetchServerShareCard(format);
      const extension = format === "jpeg" ? "jpeg" : "png";
      downloadDataUrl(serverCard.downloadUrl, `fatezenai-daily-${reading.readingDate}.${extension}`);
      setStatus("长图已生成，可以保存或转发。");
    } catch {
      try {
        const dataUrl = await renderPng();
        downloadDataUrl(dataUrl, `fatezenai-daily-${reading.readingDate}.png`);
        setStatus("长图已生成，可以保存或转发。");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "长图生成失败");
      }
    }
  }

  async function nativeShare() {
    try {
      setStatus("正在准备系统分享...");
      const serverCard = await fetchServerShareCard("png");
      const file = await dataUrlToFile(
        serverCard.imageUrl || serverCard.downloadUrl,
        `fatezenai-daily-${reading.readingDate}.png`,
        serverCard.mimeType || "image/png",
      );
      const payload = {
        title: modeCopy.systemShareTitle,
        text: serverCard.shareText,
        files: [file],
      };

      if ("canShare" in navigator && navigator.canShare?.(payload)) {
        await navigator.share(payload);
        setStatus("已打开系统分享。");
        return;
      }

      if ("share" in navigator) {
        await navigator.share({ title: payload.title, text: payload.text, url: shareData.url });
        setStatus("已打开系统分享。");
        return;
      }

      await copyShareLink();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        const dataUrl = await renderPng();
        const file = await dataUrlToFile(dataUrl, `fatezenai-daily-${reading.readingDate}.png`, "image/png");
        const fallbackPayload = {
          title: modeCopy.systemShareTitle,
          text: shareData.text,
          files: [file],
        };

        if ("canShare" in navigator && navigator.canShare?.(fallbackPayload)) {
          await navigator.share(fallbackPayload);
          setStatus("已打开系统分享。");
          return;
        }
      } catch {
        // Fall through to the user-facing status below.
      }
      setStatus(error instanceof Error ? error.message : "分享失败，请先下载长图。");
    }
  }

  async function copyText() {
    try {
      let text = currentShareText;
      if (!serverShareCard) {
        try {
          text = (await fetchServerShareCard("png")).shareText;
        } catch {
          text = shareData.text;
        }
      }
      await navigator.clipboard.writeText(text);
      setStatus("分享文案已复制。");
    } catch {
      setStatus("当前浏览器不支持复制，请直接下载长图。");
    }
  }

  async function copyShareLink() {
    try {
      let text = currentShareText;
      if (!serverShareCard) {
        try {
          text = (await fetchServerShareCard("png")).shareText;
        } catch {
          text = shareData.text;
        }
      }
      await navigator.clipboard.writeText(`${text}\n${shareData.url}`);
      setStatus("分享链接已复制。");
    } catch {
      setStatus("当前浏览器不支持复制链接，请直接下载长图。");
    }
  }

  async function prepareInstagramShare() {
    try {
      let text = currentShareText;
      if (!serverShareCard) {
        try {
          text = (await fetchServerShareCard("png")).shareText;
        } catch {
          text = shareData.text;
        }
      }
      await navigator.clipboard.writeText(text);
      setStatus("Instagram 分享文案已复制，请下载长图后发布到 Story 或 Feed。");
    } catch {
      setStatus("当前浏览器不支持复制，请先下载长图后发布到 Instagram。");
    }
  }

  function openSocial(target: "x" | "facebook" | "telegram" | "whatsapp") {
    const encodedText = encodeURIComponent(currentShareText);
    const encodedUrl = encodeURIComponent(shareData.url);
    const urls = {
      x: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    };
    window.open(urls[target], "_blank", "noopener,noreferrer");
  }

  return (
    <div className="grid gap-4">
      <div className="overflow-hidden rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
        <div
          ref={cardRef}
          className="relative mx-auto grid min-h-[640px] w-full max-w-[360px] overflow-hidden rounded-[var(--ds-radius-xl)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-background-canvas)] p-7 text-[var(--ds-color-text-primary)]"
        >
          <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full border border-[var(--ds-color-border-default)]" />
          <div className="pointer-events-none absolute right-8 top-10 size-28 rounded-full border border-[var(--ds-color-action-default)]" />
          <div className="pointer-events-none absolute inset-x-7 bottom-28 h-px bg-[var(--ds-color-border-default)]" />

          <div className="relative z-10 grid gap-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-[var(--ds-color-action-default)]">FateZen AI</p>
                <p className="mt-2 text-xs text-[var(--ds-color-text-muted)]">{reading.readingDate}</p>
              </div>
              <div className="grid size-12 place-items-center rounded-full border border-[var(--ds-color-action-default)] text-xl font-semibold text-[var(--ds-color-action-default)]">
                {shareData.dayMark}
              </div>
            </div>

            <div className="grid gap-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[var(--ds-color-action-default)]">{modeCopy.themeLabel}</p>
              <h2 className="text-4xl font-black leading-tight tracking-normal">{shareData.theme}</h2>
              <p className="text-base leading-8 text-[var(--ds-color-text-muted)]">{shareData.oneLine}</p>
            </div>

            <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">第一行动</p>
              <p className="mt-2 text-lg font-bold leading-8">建议：{shareData.action}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <MiniList title="宜" items={shareData.doItems} />
              <MiniList title="忌" items={shareData.avoidItems} tone="risk" />
            </div>

            <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--ds-color-action-default)]">简版依据</p>
              <p className="mt-2 text-sm leading-7 text-[var(--ds-color-text-muted)]">{shareData.basis}</p>
            </div>
          </div>

          <div className="relative z-10 self-end pt-8 text-xs leading-5 text-[var(--ds-color-text-muted)]">
            <p>内容仅用于个人行动时机参考，不构成专业建议。</p>
            <p className="mt-2 font-bold text-[var(--ds-color-action-default)]">fatezenai.com</p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-5">
        <button
          type="button"
          onClick={() => downloadImage("png")}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-sm font-bold transition hover:bg-[var(--ds-color-action-subtle)]"
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          下载 PNG
        </button>
        <button
          type="button"
          onClick={() => downloadImage("jpeg")}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-sm font-bold transition hover:bg-[var(--ds-color-action-subtle)]"
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          下载 JPEG
        </button>
        <button
          type="button"
          onClick={nativeShare}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--ds-color-action-default)] px-4 py-2 text-sm font-bold text-[var(--ds-color-action-on-action)] transition hover:bg-[var(--ds-color-action-hover)]"
        >
          <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
          系统分享
        </button>
        <button
          type="button"
          onClick={copyText}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-sm font-bold transition hover:bg-[var(--ds-color-action-subtle)]"
        >
          <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
          复制文案
        </button>
        <button
          type="button"
          onClick={copyShareLink}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-sm font-bold transition hover:bg-[var(--ds-color-action-subtle)]"
        >
          <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
          复制链接
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-5">
        <SocialButton label="X" onClick={() => openSocial("x")} />
        <SocialButton label="Facebook" onClick={() => openSocial("facebook")} />
        <SocialButton label="Instagram" onClick={prepareInstagramShare} />
        <SocialButton label="Telegram" onClick={() => openSocial("telegram")} />
        <SocialButton label="WhatsApp" onClick={() => openSocial("whatsapp")} />
      </div>
      <p className="text-xs leading-6 text-[var(--ds-color-text-muted)]">
        Instagram 通常不支持网页直接发图，点击 Instagram 会复制文案；请先下载长图，再发布到 Story 或 Feed。
      </p>
      {serverShareCard?.metadata?.privacyLevel === "safe_public" ? (
        <p className="text-xs leading-6 text-[var(--ds-color-text-muted)]">分享长图已按公开安全字段生成，不包含个人出生资料。</p>
      ) : null}
      {status ? <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">{status}</p> : null}
    </div>
  );
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

async function dataUrlToFile(dataUrl: string, filename: string, mimeType: string) {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], filename, { type: mimeType });
}

function MiniList({ title, items, tone = "good" }: { title: string; items: string[]; tone?: "good" | "risk" }) {
  return (
    <div className="rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-3">
      <p className={`text-sm font-black ${tone === "risk" ? "text-[var(--ds-color-status-destructive)]" : "text-[var(--ds-color-action-default)]"}`}>{title}</p>
      <ul className="mt-2 grid gap-1 text-xs leading-5 text-[var(--ds-color-text-muted)]">
        {items.map((item) => (
          <li key={item}>- {item}</li>
        ))}
      </ul>
    </div>
  );
}

function SocialButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-10 rounded-full border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-3 py-2 text-xs font-bold transition hover:bg-[var(--ds-color-action-subtle)]"
    >
      {label}
    </button>
  );
}

function buildShareData(reading: AccountDailyReading) {
  const full = reading.full;
  const timing = full?.timing ?? reading.preview.timing;
  const savedShareCard = full?.shareCard;
  const dateMode = full?.historyAccess?.dateMode ?? "today";
  const modeCopy = getLocalShareModeCopy(dateMode);
  const theme = full?.theme ?? reading.preview.keyword;
  const oneLine = savedShareCard?.subtitle ?? full?.overall.summary ?? reading.preview.oneLine;
  const action = full?.action?.firstAction ?? full?.career.bestAction ?? reading.preview.shortAdvice;
  const doItems = (full?.yiJi?.suitable?.length ? full.yiJi.suitable : full?.do ?? [reading.preview.shortAdvice]).slice(0, 2);
  const avoidItems = (full?.yiJi?.avoid?.length ? full.yiJi.avoid : full?.avoid ?? [reading.preview.riskHint]).slice(0, 2);
  const basis = timing
    ? `流日 ${timing.dayPillar}，十神 ${timing.dayTenGod}。${timing.timingSummary}`
    : `${modeCopy.basisFallback}、基础命盘与行动风险生成。`;
  const dayMark = timing?.dayPillar?.slice(0, 1) || theme.slice(0, 1);
  const title = savedShareCard?.title ?? `FateZen AI ${modeCopy.titleLabel}：${theme}`;
  const text = [
    title,
    `${modeCopy.themeLabel}：${theme}`,
    `${modeCopy.summaryLabel}：${oneLine}`,
    `第一行动：${action}`,
    "内容仅用于个人行动时机参考，不构成专业建议。",
  ].join("\n");

  return {
    dateMode,
    theme,
    oneLine,
    action,
    doItems,
    avoidItems,
    basis,
    dayMark,
    text,
    url: "https://fatezenai.com/daily",
  };
}

function getLocalShareModeCopy(dateMode: "past" | "today" | "future") {
  if (dateMode === "past") {
    return {
      titleLabel: "历史记录",
      themeLabel: "历史主题",
      summaryLabel: "历史判断",
      basisFallback: "依据历史日期节律",
      systemShareTitle: "FateZen AI 历史记录",
    };
  }
  return {
    titleLabel: "今日信号",
    themeLabel: "今日主题",
    summaryLabel: "一句判断",
    basisFallback: "依据今日节律",
    systemShareTitle: "FateZen AI 今日信号",
  };
}

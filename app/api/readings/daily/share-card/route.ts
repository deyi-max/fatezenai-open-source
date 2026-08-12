import { apiError, apiOk } from "@/lib/api/responses";
import type { DailyDateAccess } from "@/lib/readings/date-access";
import {
  DailyReadingRequirementError,
  generateOrLoadAccountDailyReading,
} from "@/lib/readings/account-daily-service";
import { InvalidDailyPostureError } from "@/lib/readings/map-daily-reading-row";
import type { AccountDailyReading } from "@/lib/readings/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { designSystemTokens } from "@/design-system/tokens/generated/tokens";
import sharp from "sharp";

type ShareCardRequest = {
  date?: string;
  template?: ShareCardTemplate;
  format?: "png" | "jpeg";
};

type ShareCardTemplate = "jade_mist_v1";

const SHARE_CARD_IMAGE_WIDTH = 1080;
const SHARE_CARD_IMAGE_HEIGHT = 1920;
const SHARE_CARD_ASPECT_RATIO = "9:16";
const SHARE_CARD_COLOR = Object.freeze({
  canvas: designSystemTokens["color.background.canvas"],
  surface: designSystemTokens["color.surface.default"],
  text: designSystemTokens["color.text.primary"],
  muted: designSystemTokens["color.text.muted"],
  border: designSystemTokens["color.border.default"],
  action: designSystemTokens["color.action.default"],
  destructive: designSystemTokens["color.status.destructive"],
});
const SHARE_CARD_OPACITY = Object.freeze({
  surface: percentageToUnit(designSystemTokens["opacity.surface.subtle"]),
});
const SHARE_CARD_FONT_FAMILY = escapeSvg(designSystemTokens["typography.body"].fontFamily);

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录后生成个人长图", 401);
  }

  try {
    const body = await readBody(request);
    const result = await generateOrLoadAccountDailyReading({
      supabase,
      userId: user.id,
      requestedDate: body.date,
      user,
    });
    const template = resolveTemplate();
    const safeCard = buildSafeShareCard(result.reading, result.dateAccess.dateMode);
    const svg = renderShareSvg(safeCard);
    const format = body.format === "jpeg" ? "jpeg" : "png";
    const image = await renderShareImage(svg, format);

    return apiOk({
      status: "ok",
      imageUrl: image.dataUrl,
      downloadUrl: image.dataUrl,
      shareText: safeCard.shareText,
      privacyLevel: "safe_public" as const,
      template,
      format,
      mimeType: image.mimeType,
      imageWidth: SHARE_CARD_IMAGE_WIDTH,
      imageHeight: SHARE_CARD_IMAGE_HEIGHT,
      aspectRatio: SHARE_CARD_ASPECT_RATIO,
      dateMode: result.dateAccess.dateMode,
      dateAccess: result.dateAccess,
      includedSections: safeCard.metadata.includedSections,
      metadata: safeCard.metadata,
    });
  } catch (shareError) {
    if (shareError instanceof DailyReadingRequirementError) {
      return apiError(
        shareError.code,
        shareError.message,
        shareError.status,
        shareError.diagnostic,
      );
    }
    if (shareError instanceof InvalidDailyPostureError) {
      return apiError(shareError.code, "Today 历史数据状态异常，请重新生成该日判断。", 409, shareError.diagnostic);
    }

    return apiError(
      "DAILY_SHARE_CARD_FAILED",
      shareError instanceof Error ? shareError.message : "今日长图生成失败",
      500,
    );
  }
}

function resolveTemplate(): ShareCardTemplate {
  return "jade_mist_v1";
}

async function readBody(request: Request): Promise<ShareCardRequest> {
  try {
    return (await request.json()) as ShareCardRequest;
  } catch {
    return {};
  }
}

async function renderShareImage(svg: string, format: "png" | "jpeg") {
  const source = Buffer.from(svg, "utf8");
  const buffer =
    format === "jpeg"
      ? await sharp(source).flatten({ background: SHARE_CARD_COLOR.canvas }).jpeg({ quality: 92, mozjpeg: true }).toBuffer()
      : await sharp(source).png({ quality: 92 }).toBuffer();
  const mimeType = format === "jpeg" ? "image/jpeg" : "image/png";
  const prefix = format === "jpeg" ? "data:image/jpeg;base64" : "data:image/png;base64";

  return {
      mimeType,
      dataUrl: `${prefix},${buffer.toString("base64")}`,
      imageWidth: 1080,
      imageHeight: 1920,
      aspectRatio: "9:16",
  };
}

function buildSafeShareCard(reading: AccountDailyReading, dateMode: DailyDateAccess["dateMode"]) {
  const full = reading.full;
  const savedShareCard = full?.shareCard;
  const theme = full?.theme ?? reading.preview.keyword;
  const modeCopy = getShareModeCopy(dateMode);
  const dateModeLabel = getShareDateModeLabel(dateMode);
  const oneLine = savedShareCard?.subtitle ?? full?.overall.summary ?? reading.preview.oneLine;
  const firstAction = full?.action?.firstAction ?? full?.career.bestAction ?? reading.preview.shortAdvice;
  const doItems = (full?.yiJi?.suitable?.length ? full.yiJi.suitable : full?.do ?? [reading.preview.shortAdvice]).slice(0, 2);
  const avoidItems = (full?.yiJi?.avoid?.length ? full.yiJi.avoid : full?.avoid ?? [reading.preview.riskHint]).slice(0, 2);
  const basis =
    full?.basis?.find((item) => item.label !== "反馈校准")?.content ??
    reading.preview.timing?.timingSummary ??
    `基于${modeCopy.basisDateLabel}生成行动参考。`;
  const title = savedShareCard?.title ?? `FateZen AI ${modeCopy.titleLabel}：${theme}`;
  const shareText = `${title}\n${modeCopy.summaryLabel}：${oneLine}\n第一行动：${firstAction}\n内容仅用于个人行动时机参考，不构成专业建议。`;

  return {
    date: reading.readingDate,
    dateMode,
    dateModeLabel,
    title,
    themeLabel: modeCopy.themeLabel,
    theme,
    oneLine,
    firstAction,
    doItems,
    avoidItems,
    basis,
    shareText,
    metadata: {
      template: savedShareCard?.template ?? "jade_mist_v1",
      privacyLevel: savedShareCard?.privacyLevel ?? ("safe_public" as const),
      dateMode,
      includedSections: savedShareCard?.includedSections ?? [
        "date",
        "theme",
        "summary",
        "firstAction",
        "yiJi",
        "basis",
        "brand",
        "disclaimer",
      ],
      source: "saved_daily_reading",
    },
  };
}

function getShareDateModeLabel(dateMode: DailyDateAccess["dateMode"]) {
  if (dateMode === "future") return "不支持的未来日期";
  if (dateMode === "past") return "历史记录";
  return "今日信号";
}

function getShareModeCopy(dateMode: DailyDateAccess["dateMode"]) {
  if (dateMode === "future") return getShareModeCopy("today");
  if (dateMode === "past") {
    return {
      titleLabel: "历史记录",
      themeLabel: "历史主题",
      summaryLabel: "历史判断",
      basisDateLabel: "历史日期节律",
    };
  }
  return {
    titleLabel: "今日信号",
    themeLabel: "今日主题",
    summaryLabel: "一句判断",
    basisDateLabel: "今日节律",
  };
}

function renderShareSvg(card: ReturnType<typeof buildSafeShareCard>) {
  const doText = card.doItems.join(" / ");
  const avoidText = card.avoidItems.join(" / ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <rect width="1080" height="1920" fill="${SHARE_CARD_COLOR.canvas}"/>
  <rect x="760" y="104" width="230" height="42" fill="${SHARE_CARD_COLOR.text}"/>
  <rect x="870" y="104" width="120" height="42" fill="${designSystemTokens["color.brand.signal"]}"/>
  <line x1="760" y1="174" x2="990" y2="174" stroke="${SHARE_CARD_COLOR.text}" stroke-width="2"/>
  <line x1="875" y1="146" x2="875" y2="216" stroke="${SHARE_CARD_COLOR.text}" stroke-width="2"/>
  <text x="90" y="120" fill="${SHARE_CARD_COLOR.action}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="28" font-weight="700" letter-spacing="8">TODAY SIGNAL</text>
  <text x="90" y="168" fill="${SHARE_CARD_COLOR.muted}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="28">${escapeSvg(card.date)}</text>
  <text x="90" y="218" fill="${SHARE_CARD_COLOR.action}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="24" font-weight="700" letter-spacing="5">${escapeSvg(card.dateModeLabel)}</text>
  <text x="90" y="340" fill="${SHARE_CARD_COLOR.text}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="72" font-weight="800">${escapeSvg(card.theme)}</text>
  ${multilineText(card.oneLine, 90, 440, 42, 58, SHARE_CARD_COLOR.muted, 18)}
  <rect x="90" y="690" width="900" height="250" rx="36" fill="${SHARE_CARD_COLOR.surface}" fill-opacity="${SHARE_CARD_OPACITY.surface}" stroke="${SHARE_CARD_COLOR.border}"/>
  <text x="130" y="760" fill="${SHARE_CARD_COLOR.action}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="28" font-weight="700" letter-spacing="6">第一行动</text>
  ${multilineText(`建议：${card.firstAction}`, 130, 830, 40, 56, SHARE_CARD_COLOR.text, 17, 820)}
  <rect x="90" y="1010" width="430" height="240" rx="32" fill="${SHARE_CARD_COLOR.surface}" fill-opacity="${SHARE_CARD_OPACITY.surface}" stroke="${SHARE_CARD_COLOR.border}"/>
  <text x="130" y="1080" fill="${SHARE_CARD_COLOR.action}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="30" font-weight="700">宜</text>
  ${multilineText(doText, 130, 1140, 34, 48, SHARE_CARD_COLOR.muted, 14, 340)}
  <rect x="560" y="1010" width="430" height="240" rx="32" fill="${SHARE_CARD_COLOR.surface}" fill-opacity="${SHARE_CARD_OPACITY.surface}" stroke="${SHARE_CARD_COLOR.border}"/>
  <text x="600" y="1080" fill="${SHARE_CARD_COLOR.destructive}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="30" font-weight="700">忌</text>
  ${multilineText(avoidText, 600, 1140, 34, 48, SHARE_CARD_COLOR.muted, 14, 340)}
  <rect x="90" y="1320" width="900" height="270" rx="36" fill="${SHARE_CARD_COLOR.surface}" fill-opacity="${SHARE_CARD_OPACITY.surface}" stroke="${SHARE_CARD_COLOR.border}"/>
  <text x="130" y="1390" fill="${SHARE_CARD_COLOR.action}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="28" font-weight="700" letter-spacing="6">简版依据</text>
  ${multilineText(card.basis, 130, 1460, 32, 46, SHARE_CARD_COLOR.muted, 18, 820)}
  <text x="90" y="1758" fill="${SHARE_CARD_COLOR.muted}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="26">内容仅用于个人行动时机参考，不构成专业建议。</text>
  <text x="90" y="1818" fill="${SHARE_CARD_COLOR.action}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="30" font-weight="700">fatezenai.com</text>
</svg>`;
}

function multilineText(
  value: string,
  x: number,
  y: number,
  fontSize: number,
  lineHeight: number,
  color: string,
  maxChars: number,
  maxWidth = 900,
) {
  const lines = wrapText(value, maxChars).slice(0, 4);
  return lines
    .map(
      (line, index) =>
        `<text x="${x}" y="${y + index * lineHeight}" fill="${color}" font-family="${SHARE_CARD_FONT_FAMILY}" font-size="${fontSize}" textLength="${Math.min(line.length * fontSize, maxWidth)}" lengthAdjust="spacingAndGlyphs">${escapeSvg(line)}</text>`,
    )
    .join("\n  ");
}

function percentageToUnit(value: string) {
  return String(Number.parseFloat(value) / 100);
}

function wrapText(value: string, maxChars: number) {
  const clean = value.replace(/\s+/g, " ").trim();
  const lines: string[] = [];
  for (let index = 0; index < clean.length; index += maxChars) {
    lines.push(clean.slice(index, index + maxChars));
  }
  return lines.length ? lines : [""];
}

function escapeSvg(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

import { assertSafeExpressionContext, type SafeExpressionContext } from "@/lib/expression/context";
import type { AccountDailyReading } from "@/lib/readings/types";

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

type DailyExpressionPatch = {
  previewOneLine?: string;
  previewShortAdvice?: string;
  overallSummary?: string;
  careerReading?: string;
  loveReading?: string;
  wealthReading?: string;
  selfReading?: string;
  do?: string[];
  avoid?: string[];
  riskReminder?: string;
};

const RAW_BIRTH_PATTERNS = [
  /birth(Date|Time|Place)/i,
  /birth_(date|time|place)/i,
  /出生日期|出生时间|出生地点/,
];

export function isLlmExpressionEnabled() {
  return process.env.FATEZEN_ENABLE_LLM_EXPRESSION === "1";
}

export async function maybeEnhanceDailyExpression(input: {
  reading: AccountDailyReading;
  expressionContext: SafeExpressionContext;
}): Promise<AccountDailyReading> {
  if (!isLlmExpressionEnabled()) return input.reading;

  const patch = await requestExpressionJson<DailyExpressionPatch>({
    task: "daily",
    expressionContext: input.expressionContext,
    deterministicDraft: {
      preview: input.reading.preview,
      full: input.reading.full,
    },
  });

  if (!patch) return input.reading;
  return applyDailyPatch(input.reading, patch);
}

async function requestExpressionJson<T>(input: {
  task: "daily";
  expressionContext: SafeExpressionContext;
  deterministicDraft: unknown;
}): Promise<T | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const payload = buildPayload(input);
  const promptText = JSON.stringify(payload);

  assertSafeExpressionContext(payload);
  if (RAW_BIRTH_PATTERNS.some((pattern) => pattern.test(promptText))) {
    throw new Error("LLM expression payload contains raw birth data marker");
  }

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: buildMessages(input.task, promptText),
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(Number(process.env.OPENAI_EXPRESSION_TIMEOUT_MS ?? 12000)),
    });

    if (!response.ok) return null;

    const json = (await response.json()) as ChatCompletionResponse;
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;

    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

function buildPayload(input: {
  task: "daily";
  expressionContext: SafeExpressionContext;
  deterministicDraft: unknown;
}) {
  return {
    task: input.task,
    expressionContext: input.expressionContext,
    deterministicDraft: input.deterministicDraft,
    outputRules: {
      language: "zh-CN",
      tone: "professional_hardcore",
      keepMeaning: true,
      doNotInventNewAstrology: true,
      doNotUseRawBirthData: true,
      returnJsonOnly: true,
    },
  };
}

function buildMessages(_task: "daily", promptText: string): ChatMessage[] {
  const schemaHint =
    "返回 JSON，可包含 previewOneLine, previewShortAdvice, overallSummary, careerReading, loveReading, wealthReading, selfReading, do, avoid, riskReminder。";

  return [
    {
      role: "system",
      content:
        "你是 FateZen AI 的中文表达层，只能把本地命理算法给出的结构化结论写得更清楚。不得新增命理事实，不得做绝对化预测，不得提供法律、医疗、财务或投资建议。",
    },
    {
      role: "user",
      content: `${schemaHint}\n\n${promptText}`,
    },
  ];
}

function applyDailyPatch(reading: AccountDailyReading, patch: DailyExpressionPatch): AccountDailyReading {
  return {
    ...reading,
    preview: {
      ...reading.preview,
      oneLine: cleanText(patch.previewOneLine) ?? reading.preview.oneLine,
      shortAdvice: cleanText(patch.previewShortAdvice) ?? reading.preview.shortAdvice,
    },
    full: reading.full
      ? {
          ...reading.full,
          overall: {
            ...reading.full.overall,
            summary: cleanText(patch.overallSummary) ?? reading.full.overall.summary,
          },
          career: {
            ...reading.full.career,
            reading: cleanText(patch.careerReading) ?? reading.full.career.reading,
          },
          love: {
            ...reading.full.love,
            reading: cleanText(patch.loveReading) ?? reading.full.love.reading,
          },
          wealth: {
            ...reading.full.wealth,
            reading: cleanText(patch.wealthReading) ?? reading.full.wealth.reading,
          },
          self: {
            ...reading.full.self,
            reading: cleanText(patch.selfReading) ?? reading.full.self.reading,
          },
          do: cleanTextArray(patch.do) ?? reading.full.do,
          avoid: cleanTextArray(patch.avoid) ?? reading.full.avoid,
          riskReminder: cleanText(patch.riskReminder) ?? reading.full.riskReminder,
        }
      : reading.full,
    generationSource: appendExpressionSource(reading.generationSource),
  };
}

function appendExpressionSource(source: string) {
  return source.includes("+llm_expression") ? source : `${source}+llm_expression`;
}

function cleanText(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length >= 4 && trimmed.length <= 1200 ? trimmed : null;
}

function cleanTextArray(value: unknown) {
  if (!Array.isArray(value)) return null;
  const cleaned = value.map(cleanText).filter((item): item is string => Boolean(item)).slice(0, 8);
  return cleaned.length > 0 ? cleaned : null;
}

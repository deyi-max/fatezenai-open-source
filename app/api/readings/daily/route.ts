import { apiError, apiOk } from "@/lib/api/responses";
import {
  DailyReadingRequirementError,
  generateOrLoadAccountDailyReading,
} from "@/lib/readings/account-daily-service";
import { InvalidDailyPostureError } from "@/lib/readings/map-daily-reading-row";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  return handleDailyReading(request);
}

export async function GET(request: Request) {
  return handleDailyReading(request);
}

async function handleDailyReading(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录", 401);
  }

  try {
    const requestedDate = await resolveReadingDate(request);
    const result = await generateOrLoadAccountDailyReading({
      supabase,
      userId: user.id,
      requestedDate,
      user,
    });
    return apiOk(result);
  } catch (dailyError) {
    if (dailyError instanceof DailyReadingRequirementError) {
      return apiError(
        dailyError.code,
        dailyError.message,
        dailyError.status,
        dailyError.diagnostic,
      );
    }
    if (dailyError instanceof InvalidDailyPostureError) {
      return apiError(dailyError.code, "Today 历史数据状态异常，请重新生成该日判断。", 409, dailyError.diagnostic);
    }

    return apiError(
      "DAILY_READING_FAILED",
      dailyError instanceof Error ? dailyError.message : "Today 判断生成失败",
      500,
    );
  }
}

async function resolveReadingDate(request: Request) {
  const url = new URL(request.url);
  const dateFromQuery = url.searchParams.get("date");
  if (dateFromQuery) return dateFromQuery;

  if (request.method === "POST") {
    try {
      const body = (await request.json()) as { date?: string };
      if (body.date) return body.date;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

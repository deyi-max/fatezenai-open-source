import { apiError, apiOk } from "@/lib/api/responses";
import { getIsoDateInTimeZone, resolveDailyDateAccess } from "@/lib/readings/date-access";
import { InvalidDailyPostureError, mapDailyReadingRow, type DailyReadingRow } from "@/lib/readings/map-daily-reading-row";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return apiError("UNAUTHORIZED", "请先登录", 401);

  try {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("timezone")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const today = getIsoDateInTimeZone(new Date(), profile?.timezone ?? "UTC");
    const access = resolveDailyDateAccess({ requestedDate: today, today });
    const { data, error: historyError } = await supabase
      .from("daily_readings")
      .select("id, reading_date, access_level, preview_json, full_json, generation_source, engine_version")
      .eq("user_id", user.id)
      .gte("reading_date", access.minSelectableDate)
      .lte("reading_date", today)
      .order("reading_date", { ascending: false })
      .limit(access.pastLookbackDays + 1);

    if (historyError) throw historyError;

    return apiOk({ access, items: (data ?? []).map((item) => mapDailyReadingRow(item as DailyReadingRow)) });
  } catch (historyError) {
    if (historyError instanceof InvalidDailyPostureError) {
      return apiError(historyError.code, "Today 历史数据状态异常，请重新生成该日判断。", 409, historyError.diagnostic);
    }
    return apiError("DATABASE_ERROR", historyError instanceof Error ? historyError.message : "Today 历史读取失败", 500);
  }
}

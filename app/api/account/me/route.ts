import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiError, apiOk } from "@/lib/api/responses";
import { ensureProfile, getLatestBirthProfile, getLatestNatalChart } from "@/lib/account/profile";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return apiError("UNAUTHORIZED", "请先登录", 401);
  }

  try {
    const profile = await ensureProfile(supabase, user);
    const birthProfile = await getLatestBirthProfile(supabase, user.id);
    const natalChart = birthProfile
      ? await getLatestNatalChart(supabase, user.id, birthProfile.id)
      : null;
    return apiOk({
      user: {
        id: user.id,
        email: user.email,
        emailConfirmedAt: user.email_confirmed_at,
      },
      profile,
      birthProfile,
      hasBirthProfile: Boolean(birthProfile),
      hasNatalChart: Boolean(natalChart),
      natalChartId: natalChart?.id ?? null,
    });
  } catch (profileError) {
    return apiError(
      "DATABASE_ERROR",
      profileError instanceof Error ? profileError.message : "账号资料读取失败",
      500,
    );
  }
}

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiError, apiOk } from "@/lib/api/responses";
import { ensureProfile } from "@/lib/account/profile";

const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  locale: z.enum(["zh-CN", "en-US"]).optional(),
});

export async function PATCH(request: Request) {
  const body = await request.json();
  const parsed = profilePatchSchema.safeParse(body);

  if (!parsed.success) {
    return apiError("BAD_REQUEST", parsed.error.issues[0]?.message ?? "参数错误", 400);
  }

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
    const patch = parsed.data;
    const updateValues: Record<string, string> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.displayName !== undefined) updateValues.display_name = patch.displayName;
    if (patch.timezone !== undefined) updateValues.timezone = patch.timezone;
    if (patch.locale !== undefined) updateValues.locale = patch.locale;
    if (profile.onboarding_status === "registered" || profile.onboarding_status === "email_verified") {
      updateValues.onboarding_status = "profile_completed";
    }

    const { data, error: updateError } = await supabase
      .from("profiles")
      .update(updateValues)
      .eq("id", user.id)
      .select("*")
      .single();

    if (updateError) throw updateError;
    return apiOk({ profile: data });
  } catch (updateError) {
    return apiError(
      "DATABASE_ERROR",
      updateError instanceof Error ? updateError.message : "账号资料更新失败",
      500,
    );
  }
}

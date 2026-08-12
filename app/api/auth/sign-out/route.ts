import { apiError, apiOk } from "@/lib/api/responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return apiError("UNAUTHORIZED", "请先登录", 401);
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    return apiError("SIGN_OUT_FAILED", "退出登录失败，请稍后重试。", 500);
  }

  return apiOk({ signedOut: true });
}

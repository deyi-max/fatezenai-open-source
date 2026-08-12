import { apiError, apiOk } from "@/lib/api/responses";
import { authCallbackUrl } from "@/lib/auth/urls";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return apiError("UNAUTHORIZED", "请先登录后再重新发送确认邮件。", 401);
  }

  if (!user.email) {
    return apiError("EMAIL_MISSING", "当前账号没有可发送确认邮件的邮箱。", 400);
  }

  if (user.email_confirmed_at) {
    return apiOk({ resent: false, alreadyConfirmed: true });
  }

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: user.email,
    options: {
      emailRedirectTo: authCallbackUrl("/account/setup"),
    },
  });

  if (error) {
    return apiError("RESEND_CONFIRMATION_FAILED", "确认邮件发送失败，请稍后再试。", 500);
  }

  return apiOk({ resent: true, alreadyConfirmed: false });
}

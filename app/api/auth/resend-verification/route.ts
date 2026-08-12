import { createClient } from "@supabase/supabase-js";
import { apiError, apiOk } from "@/lib/api/responses";
import { checkRateLimit, getRequestIp } from "@/lib/api/rate-limit";
import { findAuthUserByEmail, isEmailConfirmed } from "@/lib/auth/admin-users";
import { authCallbackUrl, getSafeNextPath } from "@/lib/auth/urls";
import { validateEmail } from "@/lib/auth/validation";
import { formatAuthError } from "@/lib/auth/errors";

function createPublicAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Supabase public auth env is not configured");
  }

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_JSON", "请求格式不正确。", 400);
  }

  const payload = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const emailResult = validateEmail(payload.email);
  if (!emailResult.ok) return apiError(emailResult.code, emailResult.message, 400);

  const ip = getRequestIp(request);
  const rateLimit = checkRateLimit({
    key: `auth:resend-verification:${ip}:${emailResult.value}`,
    limit: 3,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.ok) {
    return apiError("RATE_LIMITED", "确认邮件发送过于频繁，请稍后再试。", 429);
  }

  let user = null;
  try {
    user = await findAuthUserByEmail(emailResult.value);
  } catch {
    return apiError("AUTH_STATUS_UNAVAILABLE", "暂时无法确认账号状态，请稍后再试。", 503);
  }

  if (!user) {
    return apiError("EMAIL_NOT_REGISTERED", "该邮箱尚未注册，请先创建账号。", 404);
  }

  if (isEmailConfirmed(user)) {
    return apiError("EMAIL_ALREADY_CONFIRMED", "该邮箱已完成验证，请直接登录。", 409);
  }

  const next = getSafeNextPath(typeof payload.next === "string" ? payload.next : null, "/account/setup");
  const supabase = createPublicAuthClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: emailResult.value,
    options: {
      emailRedirectTo: authCallbackUrl(next),
    },
  });

  if (error) {
    return apiError("RESEND_VERIFICATION_FAILED", formatAuthError(error.message), 400);
  }

  return apiOk({
    resent: true,
    email: emailResult.value,
    next,
  });
}

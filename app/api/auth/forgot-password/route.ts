import { createClient } from "@supabase/supabase-js";
import { apiError, apiOk } from "@/lib/api/responses";
import { checkRateLimit, getRequestIp } from "@/lib/api/rate-limit";
import { findAuthUserByEmail, getUserProviders } from "@/lib/auth/admin-users";
import { formatAuthError } from "@/lib/auth/errors";
import { authCallbackUrl } from "@/lib/auth/urls";
import { validateEmail } from "@/lib/auth/validation";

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
    key: `auth:forgot-password:${ip}:${emailResult.value}`,
    limit: 4,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.ok) {
    return apiError("RATE_LIMITED", "重置密码请求过于频繁，请稍后再试。", 429);
  }

  let existingUser = null;
  try {
    existingUser = await findAuthUserByEmail(emailResult.value);
  } catch {
    return apiError("AUTH_STATUS_UNAVAILABLE", "暂时无法确认账号状态，请稍后再试。", 503);
  }

  if (!existingUser) {
    return apiError("ACCOUNT_NOT_FOUND", "该邮箱尚未注册，请先创建账号。", 404);
  }

  const providers = getUserProviders(existingUser);
  if (providers.length === 1 && providers[0] !== "email") {
    return apiError("PASSWORD_LOGIN_UNAVAILABLE", "该邮箱已通过 Google 登录创建账号，请使用 Google 继续。", 409);
  }

  const supabase = createPublicAuthClient();
  const { error } = await supabase.auth.resetPasswordForEmail(emailResult.value, {
    redirectTo: authCallbackUrl("/reset-password"),
  });

  if (error) {
    return apiError("RESET_EMAIL_FAILED", formatAuthError(error.message), 400);
  }

  return apiOk({
    email: emailResult.value,
    emailSent: true,
  });
}

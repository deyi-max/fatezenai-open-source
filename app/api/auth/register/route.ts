import { createClient } from "@supabase/supabase-js";
import { apiError, apiOk } from "@/lib/api/responses";
import { checkRateLimit, getRequestIp } from "@/lib/api/rate-limit";
import { findAuthUserByEmail, getUserProviders, isEmailConfirmed } from "@/lib/auth/admin-users";
import { authCallbackUrl, getSafeNextPath } from "@/lib/auth/urls";
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/auth/validation";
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

function validationError(result: { ok: false; code: string; message: string }) {
  return apiError(result.code, result.message, 400);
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
  if (!emailResult.ok) return validationError(emailResult);

  const ip = getRequestIp(request);
  const rateLimit = checkRateLimit({
    key: `auth:register:${ip}:${emailResult.value}`,
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.ok) {
    return apiError("RATE_LIMITED", "注册请求过于频繁，请稍后再试。", 429);
  }

  const displayNameResult = validateDisplayName(payload.displayName);
  if (!displayNameResult.ok) return validationError(displayNameResult);

  const passwordResult = validatePassword(payload.password, emailResult.value);
  if (!passwordResult.ok) return validationError(passwordResult);

  const confirmationResult = validatePasswordConfirmation(passwordResult.value, payload.confirmPassword);
  if (!confirmationResult.ok) return validationError(confirmationResult);

  if (payload.termsAccepted !== true) {
    return apiError("TERMS_NOT_ACCEPTED", "请先阅读并同意服务条款与免责声明。", 400);
  }

  let existingUser = null;
  try {
    existingUser = await findAuthUserByEmail(emailResult.value);
  } catch {
    return apiError("AUTH_STATUS_UNAVAILABLE", "暂时无法确认账号状态，请稍后再试。", 503);
  }

  if (existingUser) {
    if (isEmailConfirmed(existingUser)) {
      const providers = getUserProviders(existingUser);
      const message = providers.length === 1 && providers[0] !== "email"
        ? "该邮箱已通过三方登录创建账号，请使用对应方式继续。"
        : "该邮箱已注册，请直接登录，或使用找回密码。";
      return apiError("EMAIL_ALREADY_REGISTERED", message, 409);
    }

    return apiError("EMAIL_UNCONFIRMED", "该邮箱已创建账号，但尚未完成邮箱验证。", 409);
  }

  const next = getSafeNextPath(typeof payload.next === "string" ? payload.next : null, "/account/setup");
  const supabase = createPublicAuthClient();
  const { error } = await supabase.auth.signUp({
    email: emailResult.value,
    password: passwordResult.value,
    options: {
      emailRedirectTo: authCallbackUrl(next),
      data: {
        display_name: displayNameResult.value,
        terms_accepted: true,
        terms_version: "2026-06-03",
      },
    },
  });

  if (error) {
    return apiError("SIGNUP_FAILED", formatAuthError(error.message), 400);
  }

  return apiOk({
    email: emailResult.value,
    emailSent: true,
    next,
  });
}

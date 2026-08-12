import { apiError, apiOk } from "@/lib/api/responses";
import { checkRateLimit, getRequestIp } from "@/lib/api/rate-limit";
import { getSafeNextPath } from "@/lib/auth/urls";
import { validateEmail } from "@/lib/auth/validation";
import { ensureProfile, getLatestBirthProfile } from "@/lib/account/profile";
import { formatAuthError } from "@/lib/auth/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function resolvePostLoginPath({
  requestedNext,
  hasBirthProfile,
}: {
  requestedNext: string;
  hasBirthProfile: boolean;
}) {
  if (!hasBirthProfile) return "/account/setup";
  if (requestedNext !== "/account/continue" && requestedNext !== "/login") return requestedNext;
  return "/account";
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

  const password = typeof payload.password === "string" ? payload.password : "";
  if (!password) {
    return apiError("PASSWORD_REQUIRED", "请输入账号密码后再登录。", 400);
  }

  const ip = getRequestIp(request);
  const rateLimit = checkRateLimit({
    key: `auth:login:${ip}:${emailResult.value}`,
    limit: 8,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.ok) {
    return apiError("RATE_LIMITED", "登录请求过于频繁，请稍后再试。", 429);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailResult.value,
    password,
  });

  if (error || !data.user) {
    const message = formatAuthError(error?.message);

    if (message.includes("邮箱还没有完成验证")) {
      return apiError("EMAIL_NOT_CONFIRMED", "邮箱尚未完成验证，请先点击确认邮件，或重新发送确认邮件。", 403);
    }

    const profile = await findProfileAuthProfile(emailResult.value);
    if (!profile.exists) {
      return apiError("ACCOUNT_NOT_FOUND", "该邮箱尚未注册，请先创建账号。", 404);
    }

    if (profile.authProvider && profile.authProvider !== "email") {
      return apiError("PASSWORD_LOGIN_UNAVAILABLE", "该邮箱已通过 Google 登录创建账号，请使用 Google 继续。", 409);
    }

    return apiError("PASSWORD_INCORRECT", "邮箱或密码不正确。", 401);
  }

  await ensureProfile(supabase, data.user);
  const birthProfile = await getLatestBirthProfile(supabase, data.user.id);
  const requestedNext = getSafeNextPath(typeof payload.next === "string" ? payload.next : null, "/account/continue");

  return apiOk({
    next: resolvePostLoginPath({
      requestedNext,
      hasBirthProfile: Boolean(birthProfile),
    }),
  });
}

async function findProfileAuthProfile(email: string) {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("auth_provider")
      .ilike("email", email)
      .limit(1)
      .maybeSingle();

    if (error) return { exists: false, authProvider: null };
    return {
      exists: Boolean(data),
      authProvider: typeof data?.auth_provider === "string" ? data.auth_provider : null,
    };
  } catch {
    return { exists: true, authProvider: null };
  }
}

import { createClient } from "@supabase/supabase-js";
import { apiError, apiOk } from "@/lib/api/responses";
import { checkRateLimit, getRequestIp } from "@/lib/api/rate-limit";
import { findAuthUserByEmail, getUserProviders } from "@/lib/auth/admin-users";
import { authCallbackUrl } from "@/lib/auth/urls";
import { validateEmail } from "@/lib/auth/validation";

const neutralMessage = "如果该邮箱存在，我们会发送账号恢复邮件。";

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
    key: `auth:recover-account:${ip}:${emailResult.value}`,
    limit: 4,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.ok) {
    return apiError("RATE_LIMITED", "请求过于频繁，请稍后再试。", 429);
  }

  try {
    const existingUser = await findAuthUserByEmail(emailResult.value);
    const providers = existingUser ? getUserProviders(existingUser) : [];
    const canUsePasswordRecovery = existingUser && (providers.length === 0 || providers.includes("email"));

    if (canUsePasswordRecovery) {
      const supabase = createPublicAuthClient();
      await supabase.auth.resetPasswordForEmail(emailResult.value, {
        redirectTo: authCallbackUrl("/reset-password"),
      });
    }
  } catch {
    // Keep account recovery neutral and non-enumerating.
  }

  return apiOk({ message: neutralMessage });
}

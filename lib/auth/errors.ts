export function formatAuthError(message?: string | null) {
  const normalized = message?.toLowerCase().trim() ?? "";

  if (!normalized) {
    return "认证失败，请稍后重试。";
  }

  if (normalized.includes("invalid login credentials")) {
    return "邮箱或密码不正确。";
  }

  if (normalized.includes("email not confirmed")) {
    return "邮箱还没有完成验证，请先点击邮箱里的确认链接。";
  }

  if (
    normalized.includes("user already registered") ||
    normalized.includes("already registered") ||
    normalized.includes("already exists")
  ) {
    return "这个邮箱已经注册，请直接登录或找回密码。";
  }

  if (normalized.includes("password should be") || normalized.includes("weak password")) {
    return "密码强度不足，请使用至少 8 位密码。";
  }

  if (
    normalized.includes("over_email_send_rate_limit") ||
    normalized.includes("email rate limit exceeded")
  ) {
    return "系统邮件发送额度已用完，请稍后再试。";
  }

  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "请求太频繁，请稍后再试。";
  }

  if (
    normalized.includes("provider is not enabled") ||
    normalized.includes("unsupported provider") ||
    normalized.includes("oauth")
  ) {
    return "Google 登录暂未完成配置，请先使用邮箱密码登录。";
  }

  if (
    normalized.includes("expired") ||
    normalized.includes("invalid token") ||
    normalized.includes("otp")
  ) {
    return "登录链接已失效，请重新登录或重新发送邮件。";
  }

  return "认证失败，请检查信息后重试。";
}

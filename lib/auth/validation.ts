export type AuthValidationResult =
  | { ok: true; value: string }
  | { ok: false; code: string; message: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const commonPasswords = new Set([
  "12345678",
  "123456789",
  "password",
  "password123",
  "qwerty123",
  "abc123456",
  "11111111",
  "00000000",
]);

export function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateEmail(value: unknown): AuthValidationResult {
  const email = normalizeEmail(value);

  if (!email) {
    return { ok: false, code: "EMAIL_REQUIRED", message: "请输入邮箱地址。" };
  }

  if (email.length > 254 || !emailPattern.test(email)) {
    return { ok: false, code: "EMAIL_INVALID", message: "邮箱格式不正确，请检查后重新输入。" };
  }

  return { ok: true, value: email };
}

export function validateDisplayName(value: unknown): AuthValidationResult {
  const displayName = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

  if (!displayName) {
    return { ok: false, code: "DISPLAY_NAME_REQUIRED", message: "请输入昵称。" };
  }

  if (displayName.length < 2 || displayName.length > 20) {
    return {
      ok: false,
      code: "DISPLAY_NAME_INVALID",
      message: "昵称需为 2-20 个字符，可使用中文、英文、数字和空格。",
    };
  }

  if (!/^[\p{Script=Han}A-Za-z0-9 ]+$/u.test(displayName)) {
    return {
      ok: false,
      code: "DISPLAY_NAME_INVALID",
      message: "昵称只支持中文、英文、数字和空格。",
    };
  }

  return { ok: true, value: displayName };
}

export function validatePassword(value: unknown, email?: string): AuthValidationResult {
  const password = typeof value === "string" ? value : "";

  if (!password) {
    return { ok: false, code: "PASSWORD_REQUIRED", message: "请填写密码。" };
  }

  if (password.length < 8) {
    return { ok: false, code: "PASSWORD_TOO_SHORT", message: "密码至少需要 8 位。" };
  }

  if (password.length > 72) {
    return { ok: false, code: "PASSWORD_TOO_LONG", message: "密码最多支持 72 位。" };
  }

  const lowered = password.toLowerCase();
  const emailPrefix = email?.split("@")[0]?.toLowerCase();
  const isRepeatedCharacter = new Set(password).size === 1;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasEmailPrefix = Boolean(emailPrefix && emailPrefix.length >= 4 && lowered.includes(emailPrefix));

  if (
    commonPasswords.has(lowered) ||
    isRepeatedCharacter ||
    !hasLetter ||
    !hasNumber ||
    hasEmailPrefix
  ) {
    return {
      ok: false,
      code: "PASSWORD_TOO_WEAK",
      message: "密码过于简单，请使用至少 8 位并包含字母和数字，避免使用邮箱前缀或常见密码。",
    };
  }

  return { ok: true, value: password };
}

export function validatePasswordConfirmation(password: string, confirmation: unknown): AuthValidationResult {
  const confirmPassword = typeof confirmation === "string" ? confirmation : "";

  if (!confirmPassword) {
    return { ok: false, code: "PASSWORD_CONFIRMATION_REQUIRED", message: "请再次输入密码。" };
  }

  if (password !== confirmPassword) {
    return { ok: false, code: "PASSWORD_MISMATCH", message: "两次密码不一致。" };
  }

  return { ok: true, value: confirmPassword };
}

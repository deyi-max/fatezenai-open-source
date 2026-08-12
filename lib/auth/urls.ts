export function siteOrigin() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (siteUrl && siteUrl.startsWith("https://")) return siteUrl;
  return "https://fatezenai.com";
}

export function getSafeNextPath(value: string | null | undefined, fallback = "/account/continue") {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}

export function authCallbackUrl(nextPath: string) {
  const safeNextPath = getSafeNextPath(nextPath, "/account/continue");
  return `${siteOrigin()}/auth/callback?next=${encodeURIComponent(safeNextPath)}`;
}

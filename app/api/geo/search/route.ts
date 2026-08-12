import { apiError, apiOk } from "@/lib/api/responses";
import { searchBirthPlaces } from "@/lib/geo/geoapify";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim();
  const locale = url.searchParams.get("locale") === "en" ? "en" : "zh";

  if (query.length < 2) {
    return apiError("BAD_REQUEST", "请输入至少 2 个字再搜索出生地。", 400);
  }

  try {
    const candidates = await searchBirthPlaces({ query, locale });
    return apiOk({ candidates });
  } catch (error) {
    return apiError(
      "GEOCODING_FAILED",
      error instanceof Error ? error.message : "出生地搜索失败",
      500,
    );
  }
}

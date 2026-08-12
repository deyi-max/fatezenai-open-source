import { apiError, apiOk } from "@/lib/api/responses";
import { listCatalogCities, listCatalogCountries, listCatalogStates } from "@/lib/geo/location-catalog";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const level = url.searchParams.get("level") ?? "countries";
  const countryCode = (url.searchParams.get("countryCode") ?? "").toUpperCase();
  const stateCode = url.searchParams.get("stateCode");

  if (level === "countries") return apiOk({ countries: listCatalogCountries() });

  if (!countryCode) {
    return apiError("BAD_REQUEST", "请选择国家或地区。", 400);
  }

  if (level === "states") return apiOk({ states: listCatalogStates(countryCode) });

  if (level === "cities") {
    return apiOk({ cities: listCatalogCities({ countryCode, stateCode }) });
  }

  return apiError("BAD_REQUEST", "未知地点目录类型。", 400);
}

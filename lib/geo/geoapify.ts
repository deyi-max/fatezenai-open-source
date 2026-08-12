import type { BirthPlaceCandidate } from "@/lib/geo/types";

type GeoapifyResult = {
  place_id?: string;
  formatted?: string;
  country?: string;
  country_code?: string;
  state?: string;
  city?: string;
  county?: string;
  result_type?: string;
  lat?: number;
  lon?: number;
  rank?: { confidence?: number };
  timezone?: { name?: string };
};

export async function searchBirthPlaces(input: {
  query: string;
  locale: "zh" | "en";
  limit?: number;
}): Promise<BirthPlaceCandidate[]> {
  const queries = buildBirthPlaceQueries(input.query, input.locale);
  const seen = new Set<string>();
  const candidates: BirthPlaceCandidate[] = [];

  for (const query of queries) {
    const results = await searchBirthPlacesOnce({
      ...input,
      query,
      limit: input.limit ?? 6,
    });

    for (const result of results) {
      const key = result.providerId ?? `${result.latitude}:${result.longitude}:${result.label}`;
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push(result);
      if (candidates.length >= (input.limit ?? 6)) return candidates;
    }

    if (candidates.length > 0) return candidates;
  }

  return candidates;
}

function buildBirthPlaceQueries(query: string, locale: "zh" | "en") {
  const normalized = query.trim();
  const queries = [normalized];
  const isShortChinesePlace = locale === "zh" && /^[\u4e00-\u9fff]{2,6}$/.test(normalized);

  if (isShortChinesePlace) {
    if (!normalized.endsWith("市")) queries.push(`${normalized}市`);
    queries.push(`${normalized} 中国`);
  }

  return [...new Set(queries)];
}

async function searchBirthPlacesOnce(input: {
  query: string;
  locale: "zh" | "en";
  limit?: number;
}): Promise<BirthPlaceCandidate[]> {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) throw new Error("GEOAPIFY_API_KEY is not configured");

  const params = new URLSearchParams({
    text: input.query,
    type: "city",
    lang: input.locale,
    limit: String(input.limit ?? 6),
    format: "json",
    apiKey,
  });

  const response = await fetch(`https://api.geoapify.com/v1/geocode/search?${params.toString()}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Birth place search failed");

  const payload = (await response.json()) as { results?: GeoapifyResult[] };

  return (payload.results ?? [])
    .filter((item) => typeof item.lat === "number" && typeof item.lon === "number")
    .map((item) => ({
      provider: "geoapify",
      providerId: item.place_id ?? null,
      label: item.formatted ?? [item.city, item.county, item.state, item.country].filter(Boolean).join(", "),
      country: item.country ?? null,
      countryCode: item.country_code ?? null,
      region: item.state ?? null,
      city: item.city ?? item.county ?? null,
      resultType: item.result_type ?? null,
      latitude: item.lat as number,
      longitude: item.lon as number,
      timezone: item.timezone?.name ?? null,
      confidence: item.rank?.confidence ?? null,
    }));
}

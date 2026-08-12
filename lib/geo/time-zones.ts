import { getTimeZones } from "@vvo/tzdb";

export type TimeZoneOption = {
  value: string;
  label: string;
  searchText: string;
  offset: string;
  priority: number;
};

const pinnedTimeZones = new Map([
  ["Asia/Shanghai", 1],
  ["Asia/Hong_Kong", 2],
  ["Asia/Taipei", 3],
  ["Asia/Singapore", 4],
  ["Asia/Tokyo", 5],
  ["America/Los_Angeles", 6],
  ["America/New_York", 7],
  ["Europe/London", 8],
  ["Europe/Paris", 9],
  ["Australia/Sydney", 10],
]);

export const timeZoneOptions: TimeZoneOption[] = getTimeZones()
  .map((zone) => {
    const cities = zone.mainCities ?? [];
    const cityLabel = cities.length > 0 ? cities.slice(0, 3).join(" / ") : zone.name;
    const offset = zone.currentTimeFormat?.split(" ")[0] ?? "";
    return {
      value: zone.name,
      label: `${zone.name} · ${offset} · ${zone.countryName ?? zone.continentName} · ${cityLabel}`,
      searchText: [
        zone.name,
        zone.alternativeName,
        zone.countryName,
        zone.countryCode,
        zone.continentName,
        zone.currentTimeFormat,
        zone.rawFormat,
        ...cities,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
      offset,
      priority: pinnedTimeZones.get(zone.name) ?? 1000,
    };
  })
  .sort((a, b) => a.priority - b.priority || a.value.localeCompare(b.value));

export function normalizeTimeZone(value: string | null | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return "UTC";
  return timeZoneOptions.some((item) => item.value === trimmed) ? trimmed : "UTC";
}

export function getBrowserTimeZoneFallback() {
  try {
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return normalizeTimeZone(browserZone);
  } catch {
    return "UTC";
  }
}

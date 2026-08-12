import tzLookup from "tz-lookup";

export const BIRTH_PLACE_TIMEZONE_SOURCE = "coordinates_tz_lookup_v1";
export const BIRTH_PLACE_PROVENANCE_STATUS = "verified";

export type BirthPlaceProvenanceErrorCode =
  | "UNVERIFIED_PROVIDER"
  | "MISSING_PROVIDER_ID"
  | "MISSING_CONFIDENCE"
  | "MISSING_COORDINATES"
  | "INVALID_COORDINATES"
  | "INVALID_TIMEZONE"
  | "TIMEZONE_COORDINATE_MISMATCH"
  | "STORED_PROVENANCE_UNVERIFIED";

export class BirthPlaceProvenanceError extends Error {
  constructor(
    public readonly code: BirthPlaceProvenanceErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BirthPlaceProvenanceError";
  }
}

type BirthPlaceProvenanceInput = {
  provider: "manual" | "catalog" | "geoapify";
  providerId: string | null | undefined;
  confidence: number | null | undefined;
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  timezone: string | null | undefined;
};

type StoredBirthPlaceProvenanceInput = BirthPlaceProvenanceInput & {
  provenanceStatus: string | null | undefined;
  timezoneSource: string | null | undefined;
};

export type VerifiedBirthPlaceProvenance = {
  timezone: string;
  timezoneSource: typeof BIRTH_PLACE_TIMEZONE_SOURCE;
  provenanceStatus: typeof BIRTH_PLACE_PROVENANCE_STATUS;
};

export function verifyBirthPlaceSubmission(
  input: BirthPlaceProvenanceInput,
): VerifiedBirthPlaceProvenance {
  if (input.provider === "manual") {
    throw new BirthPlaceProvenanceError(
      "UNVERIFIED_PROVIDER",
      "请从地点目录重新选择出生城市，系统需要核对经纬度与出生地时区。",
    );
  }
  if (!input.providerId?.trim()) {
    throw new BirthPlaceProvenanceError(
      "MISSING_PROVIDER_ID",
      "出生地点缺少来源编号，请重新选择城市。",
    );
  }
  if (
    typeof input.confidence !== "number" ||
    !Number.isFinite(input.confidence) ||
    input.confidence < 0 ||
    input.confidence > 1
  ) {
    throw new BirthPlaceProvenanceError(
      "MISSING_CONFIDENCE",
      "出生地点缺少来源可信度，请重新选择城市。",
    );
  }
  if (input.latitude == null || input.longitude == null) {
    throw new BirthPlaceProvenanceError(
      "MISSING_COORDINATES",
      "出生地点缺少经纬度，请重新选择城市。",
    );
  }
  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    input.latitude < -90 ||
    input.latitude > 90 ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    throw new BirthPlaceProvenanceError(
      "INVALID_COORDINATES",
      "出生地点经纬度无效，请重新选择城市。",
    );
  }

  const suppliedTimezone = canonicalizeTimeZone(input.timezone);
  if (!suppliedTimezone) {
    throw new BirthPlaceProvenanceError(
      "INVALID_TIMEZONE",
      "出生地点时区无效，请重新选择城市。",
    );
  }

  let coordinateTimezone: string;
  try {
    coordinateTimezone = tzLookup(input.latitude, input.longitude);
  } catch {
    throw new BirthPlaceProvenanceError(
      "INVALID_COORDINATES",
      "无法从出生地点经纬度确定时区，请重新选择城市。",
    );
  }
  const canonicalCoordinateTimezone = canonicalizeTimeZone(coordinateTimezone);
  if (!canonicalCoordinateTimezone) {
    throw new BirthPlaceProvenanceError(
      "INVALID_TIMEZONE",
      "无法确认出生地点时区，请重新选择城市。",
    );
  }
  if (suppliedTimezone !== canonicalCoordinateTimezone) {
    throw new BirthPlaceProvenanceError(
      "TIMEZONE_COORDINATE_MISMATCH",
      `出生地点与时区不一致：该经纬度应使用 ${canonicalCoordinateTimezone}，请重新选择城市。`,
    );
  }

  return {
    timezone: canonicalCoordinateTimezone,
    timezoneSource: BIRTH_PLACE_TIMEZONE_SOURCE,
    provenanceStatus: BIRTH_PLACE_PROVENANCE_STATUS,
  };
}

export function verifyStoredBirthPlaceProvenance(
  input: StoredBirthPlaceProvenanceInput,
): VerifiedBirthPlaceProvenance {
  if (
    input.provenanceStatus !== BIRTH_PLACE_PROVENANCE_STATUS ||
    input.timezoneSource !== BIRTH_PLACE_TIMEZONE_SOURCE
  ) {
    throw new BirthPlaceProvenanceError(
      "STORED_PROVENANCE_UNVERIFIED",
      "这份出生档案尚未完成地点与时区核对，请重新选择出生城市后再生成命盘。",
    );
  }
  return verifyBirthPlaceSubmission(input);
}

export function canonicalizeTimeZone(value: string | null | undefined) {
  const timezone = value?.trim();
  if (!timezone) return null;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: timezone }).resolvedOptions()
      .timeZone;
  } catch {
    return null;
  }
}

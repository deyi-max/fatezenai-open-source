export type BirthPlaceCandidate = {
  provider: "catalog" | "geoapify";
  providerId: string | null;
  label: string;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  resultType: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
  confidence: number | null;
};

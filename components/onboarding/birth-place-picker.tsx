"use client";

import { useEffect, useMemo, useState } from "react";
import type { BirthPlaceCandidate } from "@/lib/geo/types";

type BirthPlacePickerProps = {
  selectedLabel?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  error?: string;
  onClear: () => void;
  onSelect: (candidate: BirthPlaceCandidate) => void;
};

type CountryOption = {
  code: string;
  name: string;
  label: string;
};

type StateOption = {
  code: string;
  countryCode: string;
  name: string;
  label: string;
};

type CityOption = {
  id: string;
  name: string;
  label: string;
  countryCode: string;
  stateCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
};

type CatalogResponse =
  | { ok: true; data: { countries: CountryOption[]; states?: never; cities?: never } }
  | { ok: true; data: { states: StateOption[]; countries?: never; cities?: never } }
  | { ok: true; data: { cities: CityOption[]; countries?: never; states?: never } }
  | { ok: false; error: { message: string } };

async function fetchCatalog<T>(url: string, key: "countries" | "states" | "cities") {
  const response = await fetch(url);
  const payload = (await response.json()) as CatalogResponse;
  if (!response.ok || !payload.ok) {
    throw new Error(payload.ok ? "地点数据加载失败。" : payload.error.message);
  }

  return payload.data[key] as T;
}

function timezoneLabel(timezone?: string) {
  if (!timezone) return null;
  if (timezone === "Asia/Shanghai") return "中国标准时间（Asia/Shanghai）";
  if (timezone === "America/New_York") return "美国东部时间（America/New_York）";
  if (timezone === "America/Los_Angeles") return "美国太平洋时间（America/Los_Angeles）";
  return timezone;
}

export function BirthPlacePicker({
  selectedLabel,
  latitude,
  longitude,
  timezone,
  error,
  onClear,
  onSelect,
}: BirthPlacePickerProps) {
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [countryCode, setCountryCode] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [cityId, setCityId] = useState("");
  const [status, setStatus] = useState<string | null>("正在加载国家和地区...");

  useEffect(() => {
    let active = true;
    fetchCatalog<CountryOption[]>("/api/geo/catalog?level=countries", "countries")
      .then((items) => {
        if (!active) return;
        setCountries(items);
        setStatus(null);
      })
      .catch((catalogError) => {
        if (!active) return;
        setStatus(catalogError instanceof Error ? catalogError.message : "国家和地区加载失败。");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!countryCode) {
      return;
    }

    let active = true;
    fetchCatalog<StateOption[]>(
      `/api/geo/catalog?level=states&countryCode=${encodeURIComponent(countryCode)}`,
      "states",
    )
      .then((items) => {
        if (!active) return;
        setStates(items);
        setStatus(null);
      })
      .catch((catalogError) => {
        if (!active) return;
        setStates([]);
        setStatus(catalogError instanceof Error ? catalogError.message : "省/州加载失败。");
      });

    return () => {
      active = false;
    };
  }, [countryCode]);

  useEffect(() => {
    if (!countryCode || (states.length > 0 && !stateCode)) {
      return;
    }

    let active = true;
    const params = new URLSearchParams({ level: "cities", countryCode });
    if (stateCode) params.set("stateCode", stateCode);

    fetchCatalog<CityOption[]>(`/api/geo/catalog?${params.toString()}`, "cities")
      .then((items) => {
        if (!active) return;
        setCities(items);
        setStatus(items.length ? null : "当前地区暂无可选城市，请换一个省/州。");
      })
      .catch((catalogError) => {
        if (!active) return;
        setCities([]);
        setStatus(catalogError instanceof Error ? catalogError.message : "城市加载失败。");
      });

    return () => {
      active = false;
    };
  }, [countryCode, stateCode, states.length]);

  const selectedCountry = useMemo(
    () => countries.find((country) => country.code === countryCode) ?? null,
    [countries, countryCode],
  );
  const selectedState = useMemo(
    () => states.find((state) => state.code === stateCode) ?? null,
    [states, stateCode],
  );
  const selectedTimezoneLabel = timezoneLabel(timezone);

  function changeCountry(nextCountryCode: string) {
    setCountryCode(nextCountryCode);
    setStateCode("");
    setCityId("");
    setStates([]);
    setCities([]);
    onClear();
  }

  function changeState(nextStateCode: string) {
    setStateCode(nextStateCode);
    setCityId("");
    setCities([]);
    onClear();
  }

  function changeCity(nextCityId: string) {
    setCityId(nextCityId);
    const city = cities.find((item) => item.id === nextCityId);
    if (!city || !selectedCountry) {
      onClear();
      return;
    }

    const label = [city.label, selectedState?.label, selectedCountry.label].filter(Boolean).join(", ");
    onSelect({
      provider: "catalog",
      providerId: city.id,
      label,
      country: selectedCountry.name,
      countryCode: selectedCountry.code.toLowerCase(),
      region: selectedState?.name ?? null,
      city: city.name,
      resultType: "city",
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone,
      confidence: 1,
    });
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-4 md:grid-cols-3">
        <label className="grid min-w-0 gap-2 text-sm font-semibold text-[var(--ds-color-text-primary)]">
          <span>国家/地区</span>
          <select
            aria-label="国家/地区"
            value={countryCode}
            onChange={(event) => changeCountry(event.target.value)}
            className="min-h-12 w-full min-w-0 max-w-full rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition focus-visible:border-[var(--ds-color-action-default)]"
          >
            <option value="">请选择国家/地区</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid min-w-0 gap-2 text-sm font-semibold text-[var(--ds-color-text-primary)]">
          <span>省/州</span>
          <select
            aria-label="省/州"
            value={stateCode}
            disabled={!countryCode || states.length === 0}
            onChange={(event) => changeState(event.target.value)}
            className="min-h-12 w-full min-w-0 max-w-full rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition disabled:opacity-50 focus-visible:border-[var(--ds-color-action-default)]"
          >
            <option value="">{states.length ? "请选择省/州" : "无省/州层级"}</option>
            {states.map((state) => (
              <option key={state.code} value={state.code}>
                {state.label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid min-w-0 gap-2 text-sm font-semibold text-[var(--ds-color-text-primary)]">
          <span>城市/地点</span>
          <select
            aria-label="城市/地点"
            value={cityId}
            disabled={!countryCode || (states.length > 0 && !stateCode) || cities.length === 0}
            onChange={(event) => changeCity(event.target.value)}
            className="min-h-12 w-full min-w-0 max-w-full rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition disabled:opacity-50 focus-visible:border-[var(--ds-color-action-default)]"
          >
            <option value="">{cities.length ? "请选择城市/地点" : "等待上一步选择"}</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedLabel && latitude !== undefined && longitude !== undefined ? (
        <div className="grid gap-2 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-4 text-xs leading-5 text-[var(--ds-color-text-muted)]">
          <p className="font-semibold text-[var(--ds-color-text-primary)]">{selectedLabel}</p>
          <div className="grid gap-1 sm:grid-cols-2">
            <p>
              <span className="font-medium text-[var(--ds-color-text-primary)]">经纬度：</span>
              {latitude}, {longitude}
            </p>
            {selectedTimezoneLabel ? (
              <p>
                <span className="font-medium text-[var(--ds-color-text-primary)]">出生地时区：</span>
                {selectedTimezoneLabel}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {status ? <p className="text-xs leading-5 text-[var(--ds-color-text-muted)]">{status}</p> : null}
      {error ? <p className="text-sm text-[var(--ds-color-status-destructive)]">{error}</p> : null}
    </div>
  );
}

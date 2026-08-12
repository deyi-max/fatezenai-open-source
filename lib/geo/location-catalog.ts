import { City, Country, State } from "country-state-city";
import tzLookup from "tz-lookup";

const priorityCountryCodes = [
  "CN",
  "HK",
  "MO",
  "TW",
  "SG",
  "MY",
  "JP",
  "KR",
  "TH",
  "VN",
  "PH",
  "ID",
  "IN",
  "US",
  "CA",
  "GB",
  "AU",
  "NZ",
  "FR",
  "DE",
  "IT",
  "ES",
  "NL",
  "AE",
  "SA",
  "TR",
  "BR",
  "MX",
  "ZA",
];

const chinaStateLabels: Record<string, string> = {
  AH: "安徽",
  BJ: "北京",
  CQ: "重庆",
  FJ: "福建",
  GS: "甘肃",
  GD: "广东",
  GX: "广西",
  GZ: "贵州",
  HI: "海南",
  HE: "河北",
  HL: "黑龙江",
  HA: "河南",
  HB: "湖北",
  HN: "湖南",
  JS: "江苏",
  JX: "江西",
  JL: "吉林",
  LN: "辽宁",
  NM: "内蒙古",
  NX: "宁夏",
  QH: "青海",
  SN: "陕西",
  SD: "山东",
  SH: "上海",
  SX: "山西",
  SC: "四川",
  TJ: "天津",
  XJ: "新疆",
  XZ: "西藏",
  YN: "云南",
  ZJ: "浙江",
};

const chinaCityLabels: Record<string, string> = {
  Beijing: "北京",
  Shanghai: "上海",
  Guangzhou: "广州",
  Shenzhen: "深圳",
  Harbin: "哈尔滨",
  Putian: "莆田",
  Fuzhou: "福州",
  Xiamen: "厦门",
  Quanzhou: "泉州",
  Zhangzhou: "漳州",
  Longyan: "龙岩",
  Nanping: "南平",
  Ningde: "宁德",
  Sanming: "三明",
};

function countryDisplayName(countryCode: string) {
  try {
    return new Intl.DisplayNames(["zh-CN"], { type: "region" }).of(countryCode) ?? countryCode;
  } catch {
    return countryCode;
  }
}

function parseCoordinate(value?: string | null) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function cityTimeZone(latitude: number, longitude: number) {
  try {
    return tzLookup(latitude, longitude);
  } catch {
    return null;
  }
}

function catalogStateLabel(countryCode: string, stateCode: string, stateName: string) {
  const zhName = countryCode === "CN" ? chinaStateLabels[stateCode] : null;
  return zhName ? `${zhName} / ${stateName}` : stateName;
}

export function listCatalogCountries() {
  return Country.getAllCountries()
    .map((country) => {
      const zhName = countryDisplayName(country.isoCode);
      const isPriority = priorityCountryCodes.includes(country.isoCode);
      return {
        code: country.isoCode,
        name: country.name,
        label: zhName === country.name ? country.name : `${zhName} / ${country.name}`,
        priority: isPriority ? priorityCountryCodes.indexOf(country.isoCode) : 999,
      };
    })
    .sort((left, right) => {
      if (left.priority !== right.priority) return left.priority - right.priority;
      return left.label.localeCompare(right.label, "zh-CN");
    });
}

export function listCatalogStates(countryCode: string) {
  return State.getStatesOfCountry(countryCode).map((state) => {
    return {
      code: state.isoCode,
      countryCode: state.countryCode,
      name: state.name,
      label: catalogStateLabel(countryCode, state.isoCode, state.name),
    };
  });
}

export function listCatalogCities(input: { countryCode: string; stateCode?: string | null }) {
  const country = Country.getAllCountries().find((item) => item.isoCode === input.countryCode);
  const state = input.stateCode
    ? State.getStatesOfCountry(input.countryCode).find((item) => item.isoCode === input.stateCode)
    : null;
  const cities = input.stateCode
    ? City.getCitiesOfState(input.countryCode, input.stateCode)
    : City.getCitiesOfCountry(input.countryCode) ?? [];

  const cityOptions = cities
    .map((city) => {
      const latitude = parseCoordinate(city.latitude);
      const longitude = parseCoordinate(city.longitude);
      if (latitude === null || longitude === null) return null;

      const zhName = city.countryCode === "CN" ? chinaCityLabels[city.name] : null;
      const timezone = cityTimeZone(latitude, longitude);
      if (!timezone) return null;
      return {
        id: `${city.countryCode}:${city.stateCode}:${city.name}:${latitude}:${longitude}`,
        name: city.name,
        label: zhName ? `${zhName} / ${city.name}` : city.name,
        countryCode: city.countryCode,
        stateCode: city.stateCode,
        latitude,
        longitude,
        timezone,
      };
    })
    .filter((city) => city !== null)
    .sort((left, right) => left.label.localeCompare(right.label, "zh-CN"));

  if (cityOptions.length > 0) return cityOptions;

  if (state) {
    const latitude = parseCoordinate(state.latitude) ?? parseCoordinate(country?.latitude);
    const longitude = parseCoordinate(state.longitude) ?? parseCoordinate(country?.longitude);
    if (latitude === null || longitude === null) return [];
    const timezone = cityTimeZone(latitude, longitude);
    if (!timezone) return [];

    return [
      {
        id: `${state.countryCode}:${state.isoCode}:${state.name}:${latitude}:${longitude}`,
        name: state.name,
        label: catalogStateLabel(state.countryCode, state.isoCode, state.name),
        countryCode: state.countryCode,
        stateCode: state.isoCode,
        latitude,
        longitude,
        timezone,
      },
    ];
  }

  if (!country) return [];

  const countryLatitude = parseCoordinate(country.latitude);
  const countryLongitude = parseCoordinate(country.longitude);
  if (countryLatitude === null || countryLongitude === null) return [];
  const timezone = cityTimeZone(countryLatitude, countryLongitude);
  if (!timezone) return [];

  const countryZhName = countryDisplayName(country.isoCode);
  const countryLabel = countryZhName === country.name ? country.name : `${countryZhName} / ${country.name}`;
  return [
    {
      id: `${country.isoCode}:${country.name}:${countryLatitude}:${countryLongitude}`,
      name: country.name,
      label: countryLabel,
      countryCode: country.isoCode,
      stateCode: "",
      latitude: countryLatitude,
      longitude: countryLongitude,
      timezone,
    },
  ];
}

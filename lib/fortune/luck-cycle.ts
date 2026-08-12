import type { EightChar, SolarDate } from "lunar-javascript";
import {
  formatInstantInTimeZone,
  resolveCalculatedLocalDateTime,
  resolveLocalDateTime,
} from "@/lib/fortune/local-date-time";

export const LUCK_CYCLE_START_CONVENTION = {
  id: "three-days-per-year-second-ratio-v1",
  lunarJavascriptSect: 2,
  ageConvention: "traditional_nominal_year",
} as const;

export type LuckCycleStart = {
  method: typeof LUCK_CYCLE_START_CONVENTION.id;
  localDateTime: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  offset: {
    years: number;
    months: number;
    days: number;
    hours: number;
    minutes: number;
  };
};

type LuckCycleWithYears = {
  startYear: number | null;
  endYear: number | null;
};

export function calculateLuckCycleStart(
  eightChar: EightChar,
  gender: 0 | 1,
): LuckCycleStart {
  const lunar = eightChar.getLunar();
  const birth = lunar.getSolar();
  const yun = eightChar.getYun(
    gender,
    LUCK_CYCLE_START_CONVENTION.lunarJavascriptSect,
  );
  const term = yun.isForward() ? lunar.getNextJie() : lunar.getPrevJie();

  if (!term) {
    throw new Error("无法取得起运所需的相邻节气。");
  }

  const termSolar = term.getSolar();
  let seconds = Math.abs(toEpochSeconds(termSolar) - toEpochSeconds(birth));
  const years = Math.floor(seconds / 259_200);
  seconds %= 259_200;
  const months = Math.floor(seconds / 21_600);
  seconds %= 21_600;
  const days = Math.floor(seconds / 720);
  seconds %= 720;
  const hours = Math.floor(seconds / 30);
  seconds %= 30;
  const minutes = seconds * 2;
  const start = addOffset(solarParts(birth), {
    years,
    months,
    days,
    hours,
    minutes,
  });

  return {
    method: LUCK_CYCLE_START_CONVENTION.id,
    localDateTime: formatDateTime(start),
    ...start,
    offset: { years, months, days, hours, minutes },
  };
}

export function selectLuckCycleAtLocalDateTime<T extends LuckCycleWithYears>(
  luckCycles: readonly T[],
  firstStartLocalDateTime: string,
  localDateTime: string,
): T | null {
  const firstStart = parseDateTime(firstStartLocalDateTime);
  const reference = toComparableSeconds(parseDateTime(localDateTime));

  for (let index = 0; index < luckCycles.length; index += 1) {
    const cycle = luckCycles[index];
    if (cycle.startYear === null) continue;
    const cycleStart = withYear(firstStart, cycle.startYear);
    const nextStartYear = luckCycles[index + 1]?.startYear ?? cycle.startYear + 10;
    if (nextStartYear === null) continue;
    const nextCycleStart = withYear(firstStart, nextStartYear);
    if (
      reference >= toComparableSeconds(cycleStart) &&
      reference < toComparableSeconds(nextCycleStart)
    ) {
      return cycle;
    }
  }

  return null;
}

export function selectLuckCycleAtZonedLocalDateTime<T extends LuckCycleWithYears>(
  luckCycles: readonly T[],
  firstStartLocalDateTime: string,
  firstStartTimeZone: string,
  referenceLocalDateTime: string,
  referenceTimeZone: string,
  referenceInstantUtc?: string,
): T | null {
  const firstStart = parseDateTime(firstStartLocalDateTime);
  const referenceInstant = resolveReferenceInstant({
    localDateTime: referenceLocalDateTime,
    timeZone: referenceTimeZone,
    instantUtc: referenceInstantUtc,
  });
  const referenceInStartTimeZone = formatInstantInTimeZone(
    new Date(referenceInstant),
    firstStartTimeZone,
  );
  const referenceDate = referenceInStartTimeZone.slice(0, 10);
  const fastSelection = selectLuckCycleAtLocalDateTime(
    luckCycles,
    firstStartLocalDateTime,
    referenceInStartTimeZone,
  );

  for (let index = 0; index < luckCycles.length; index += 1) {
    const cycle = luckCycles[index];
    if (cycle.startYear === null) continue;
    const boundaryLocalDateTime = formatDateTime(
      withYear(firstStart, cycle.startYear),
    );
    if (!boundaryLocalDateTime.startsWith(`${referenceDate} `)) continue;
    const boundary = resolveCalculatedLocalDateTime({
      localDateTime: boundaryLocalDateTime,
      timezone: firstStartTimeZone,
    });
    return referenceInstant >= Date.parse(boundary.instantUtc)
      ? cycle
      : index > 0
        ? luckCycles[index - 1] ?? null
        : null;
  }

  return fastSelection;
}

export function getLuckCycleTransitionsInTimeZone(
  luckCycles: readonly LuckCycleWithYears[],
  firstStartLocalDateTime: string,
  firstStartTimeZone: string,
  targetDate: string,
  targetTimeZone: string,
) {
  const firstStart = parseDateTime(firstStartLocalDateTime);
  return luckCycles.flatMap((cycle, index) => {
    if (cycle.startYear === null) return [];
    const boundary = resolveCalculatedLocalDateTime({
      localDateTime: formatDateTime(withYear(firstStart, cycle.startYear)),
      timezone: firstStartTimeZone,
    });
    const atLocalDateTime = formatInstantInTimeZone(
      boundary.instantUtc,
      targetTimeZone,
    );
    return atLocalDateTime.startsWith(`${targetDate} `)
      ? [{
          kind: "luck_cycle" as const,
          name: `第${index + 1}步大运`,
          atLocalDateTime,
        }]
      : [];
  });
}

type SolarParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function solarParts(solar: SolarDate): SolarParts {
  return {
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    hour: solar.getHour(),
    minute: solar.getMinute(),
    second: solar.getSecond(),
  };
}

function toEpochSeconds(solar: SolarDate): number {
  const parts = solarParts(solar);
  return Math.floor(
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    ) / 1_000,
  );
}

function addOffset(
  birth: SolarParts,
  offset: LuckCycleStart["offset"],
): SolarParts {
  const second = birth.second;
  let minute = birth.minute + offset.minutes;
  let hour = birth.hour + offset.hours + Math.floor(minute / 60);
  minute %= 60;
  let day = birth.day + offset.days + Math.floor(hour / 24);
  hour %= 24;

  let year = birth.year + offset.years;
  let month = birth.month + offset.months;
  while (month > 12) {
    month -= 12;
    year += 1;
  }

  while (day > daysInMonth(year, month)) {
    day -= daysInMonth(year, month);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return { year, month, day, hour, minute, second };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatDateTime(parts: SolarParts): string {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;
}

function parseDateTime(value: string): SolarParts {
  const match =
    /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error(`无法解析当地日期时间：${value}`);
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
  };
}

function withYear(parts: SolarParts, year: number): SolarParts {
  return {
    ...parts,
    year,
    day: Math.min(parts.day, daysInMonth(year, parts.month)),
  };
}

function toComparableSeconds(parts: SolarParts): number {
  return Math.floor(
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    ) / 1_000,
  );
}

function resolveReferenceInstant(input: {
  localDateTime: string;
  timeZone: string;
  instantUtc?: string;
}) {
  if (input.instantUtc) {
    const instant = Date.parse(input.instantUtc);
    if (!Number.isFinite(instant)) throw new RangeError("无法解析 Today UTC 时刻。");
    if (formatInstantInTimeZone(input.instantUtc, input.timeZone) !== input.localDateTime) {
      throw new RangeError("Today 当地时间、时区与 UTC 时刻不一致。");
    }
    return instant;
  }

  const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(
    input.localDateTime,
  );
  if (!match) throw new RangeError(`无法解析当地日期时间：${input.localDateTime}`);
  return Date.parse(resolveLocalDateTime({
    date: match[1],
    time: match[2],
    timezone: input.timeZone,
  }).instantUtc);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

import { Solar } from "lunar-javascript";

type LuckCycleBoundaryInput = {
  startYear: number | null;
};

export type IntradayTimingSegment = {
  startLocalDateTime: string;
  endLocalDateTimeExclusive: string;
  hasIntradayTransition: boolean;
  transitions: Array<{
    kind: "solar_term" | "luck_cycle";
    name: string;
    atLocalDateTime: string;
  }>;
};

export function resolveIntradayTimingSegment(input: {
  localDateTime: string;
  luckCycleStartLocalDateTime?: string | null;
  luckCycles?: readonly LuckCycleBoundaryInput[];
  luckCycleTransitions?: Array<{
    kind: "luck_cycle";
    name: string;
    atLocalDateTime: string;
  }>;
}): IntradayTimingSegment {
  const moment = parseDateTime(input.localDateTime);
  const date = formatDate(moment);
  const dayStart = `${date} 00:00:00`;
  const dayEnd = `${formatDate(nextDay(moment))} 00:00:00`;
  const transitions: IntradayTimingSegment["transitions"] = [];

  const nextJie = Solar.fromYmdHms(
    moment.year,
    moment.month,
    moment.day,
    0,
    0,
    0,
  )
    .getLunar()
    .getNextJie();
  if (nextJie) {
    const term = nextJie.getSolar();
    const atLocalDateTime = formatDateTime({
      year: term.getYear(),
      month: term.getMonth(),
      day: term.getDay(),
      hour: term.getHour(),
      minute: term.getMinute(),
      second: term.getSecond(),
    });
    if (atLocalDateTime.startsWith(`${date} `)) {
      transitions.push({
        kind: "solar_term",
        name: nextJie.getName(),
        atLocalDateTime,
      });
    }
  }

  if (input.luckCycleStartLocalDateTime) {
    const firstStart = parseDateTime(input.luckCycleStartLocalDateTime);
    for (const [index, cycle] of (input.luckCycles ?? []).entries()) {
      if (cycle.startYear === null) continue;
      const atLocalDateTime = formatDateTime({
        ...firstStart,
        year: cycle.startYear,
        day: Math.min(
          firstStart.day,
          daysInMonth(cycle.startYear, firstStart.month),
        ),
      });
      if (atLocalDateTime.startsWith(`${date} `)) {
        transitions.push({
          kind: "luck_cycle",
          name: `第${index + 1}步大运`,
          atLocalDateTime,
        });
      }
    }
  }


  for (const transition of input.luckCycleTransitions ?? []) {
    if (transition.atLocalDateTime.startsWith(`${date} `)) {
      transitions.push(transition);
    }
  }

  transitions.sort(
    (left, right) =>
      left.atLocalDateTime.localeCompare(right.atLocalDateTime) ||
      left.kind.localeCompare(right.kind),
  );
  const splitPoints = [
    dayStart,
    ...new Set(transitions.map((transition) => transition.atLocalDateTime)),
    dayEnd,
  ];
  let startIndex = 0;
  for (let index = 0; index < splitPoints.length; index += 1) {
    if ((splitPoints[index] ?? dayEnd) > input.localDateTime) break;
    startIndex = index;
  }

  return {
    startLocalDateTime: splitPoints[startIndex] ?? dayStart,
    endLocalDateTimeExclusive: splitPoints[startIndex + 1] ?? dayEnd,
    hasIntradayTransition: transitions.length > 0,
    transitions,
  };
}

type DateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function parseDateTime(value: string): DateTimeParts {
  const match =
    /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error(`无法解析当地日期时间：${value}`);
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
  };
  if (
    parts.month < 1 ||
    parts.month > 12 ||
    parts.day < 1 ||
    parts.day > daysInMonth(parts.year, parts.month) ||
    parts.hour > 23 ||
    parts.minute > 59 ||
    parts.second > 59
  ) {
    throw new Error(`当地日期时间超出有效范围：${value}`);
  }
  return parts;
}

function nextDay(parts: DateTimeParts): DateTimeParts {
  const next = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + 1, 0, 0, 0),
  );
  return {
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
    hour: 0,
    minute: 0,
    second: 0,
  };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatDate(parts: Pick<DateTimeParts, "year" | "month" | "day">) {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

function formatDateTime(parts: DateTimeParts) {
  return `${formatDate(parts)} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

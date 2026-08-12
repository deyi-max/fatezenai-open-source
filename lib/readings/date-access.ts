export type DailyDateMode = "past" | "today" | "future";

export type DailyDateAccess = {
  requestedDate: string;
  today: string;
  minSelectableDate: string;
  maxSelectableDate: string;
  pastLookbackDays: number;
  futureLookaheadDays: 0;
  dateMode: DailyDateMode;
  canView: boolean;
  blockedReason?: "future_not_supported" | "outside_history_range";
};

export const V1_HISTORY_LOOKBACK_DAYS = 30;

export function resolveDailyDateAccess({ requestedDate, today }: { requestedDate: string; today: string }): DailyDateAccess {
  const minSelectableDate = addIsoDays(today, -V1_HISTORY_LOOKBACK_DAYS);
  const dateMode = getDateMode(requestedDate, today);
  const beforeMin = requestedDate < minSelectableDate;
  const isFuture = requestedDate > today;

  return {
    requestedDate,
    today,
    minSelectableDate,
    maxSelectableDate: today,
    pastLookbackDays: V1_HISTORY_LOOKBACK_DAYS,
    futureLookaheadDays: 0,
    dateMode,
    canView: !beforeMin && !isFuture,
    blockedReason: isFuture ? "future_not_supported" : beforeMin ? "outside_history_range" : undefined,
  };
}

export function getIsoDateInTimeZone(date: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    // Invalid user timezone falls back to UTC instead of breaking Today.
  }

  return date.toISOString().slice(0, 10);
}

export function getLocalDateTimeInTimeZone(date: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const values = Object.fromEntries(
      parts
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, part.value]),
    );
    if (
      values.year &&
      values.month &&
      values.day &&
      values.hour &&
      values.minute &&
      values.second
    ) {
      return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`;
    }
  } catch {
    // Invalid user timezone falls back to the same UTC instant.
  }

  return date.toISOString().slice(0, 19).replace("T", " ");
}

export function resolveDailyCalculationLocalDateTime(input: {
  dateKey: string;
  today: string;
  instant: Date;
  timeZone: string;
}) {
  if (input.dateKey !== input.today) return `${input.dateKey} 12:00:00`;
  const localDateTime = getLocalDateTimeInTimeZone(
    input.instant,
    input.timeZone,
  );
  return localDateTime.startsWith(`${input.dateKey} `)
    ? localDateTime
    : `${input.dateKey} 12:00:00`;
}

export function addIsoDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isoDateToNoonUtc(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`);
}

function getDateMode(requestedDate: string, today: string): DailyDateMode {
  if (requestedDate < today) return "past";
  if (requestedDate > today) return "future";
  return "today";
}

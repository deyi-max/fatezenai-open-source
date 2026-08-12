export type LocalDateTimeAssessment =
  | { status: "valid"; possibleOffsetsMinutes: [number] }
  | { status: "ambiguous"; possibleOffsetsMinutes: number[] }
  | { status: "nonexistent"; possibleOffsetsMinutes: [] }
  | {
      status: "invalid_timezone";
      possibleOffsetsMinutes: [];
      error: string;
    };

export type LocalDateTimeResolution = {
  effectiveOffsetMinutes: number;
  instantUtc: string;
};

export type CalculatedLocalDateTimeResolution = LocalDateTimeResolution & {
  resolvedLocalDateTime: string;
  resolutionPolicy: "exact" | "earlier_fold" | "next_valid_after_gap";
};

export type LocalDateTimeResolutionErrorCode =
  | "NONEXISTENT_LOCAL_TIME"
  | "AMBIGUOUS_LOCAL_TIME"
  | "OFFSET_MISMATCH"
  | "INVALID_TIMEZONE";

export class LocalDateTimeResolutionError extends RangeError {
  constructor(
    readonly code: LocalDateTimeResolutionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "LocalDateTimeResolutionError";
  }
}

export function assessLocalDateTime(input: {
  date: string;
  time: string;
  timezone: string;
}): LocalDateTimeAssessment {
  try {
    const local = parseLocalDateTime(input.date, input.time);
    const localAsUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const possibleOffsets = new Set<number>();

    for (let hours = -36; hours <= 36; hours += 6) {
      const instant = new Date(localAsUtc + hours * 60 * 60 * 1000);
      possibleOffsets.add(getOffsetMinutesAt(instant, input.timezone));
    }

    const matches = [...possibleOffsets]
      .filter((offset) => {
        const instant = new Date(localAsUtc - offset * 60_000);
        return sameLocalMinute(
          formatLocalParts(instant, input.timezone),
          local,
        );
      })
      .sort((left, right) => left - right);

    if (matches.length === 0) {
      return { status: "nonexistent", possibleOffsetsMinutes: [] };
    }
    if (matches.length > 1) {
      return { status: "ambiguous", possibleOffsetsMinutes: matches };
    }
    return {
      status: "valid",
      possibleOffsetsMinutes: [matches[0]],
    };
  } catch (error) {
    return {
      status: "invalid_timezone",
      possibleOffsetsMinutes: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export function resolveLocalDateTime(input: {
  date: string;
  time: string;
  timezone: string;
  selectedOffsetMinutes?: number | null;
}): LocalDateTimeResolution {
  const assessment = assessLocalDateTime(input);
  if (assessment.status === "invalid_timezone") {
    throw new LocalDateTimeResolutionError(
      "INVALID_TIMEZONE",
      `无法解析出生时区：${input.timezone}`,
    );
  }
  if (assessment.status === "nonexistent") {
    throw new LocalDateTimeResolutionError(
      "NONEXISTENT_LOCAL_TIME",
      "这个出生时间处于当地夏令时跳时区间，现实中不存在，请核对出生记录。",
    );
  }

  const selected = input.selectedOffsetMinutes;
  if (assessment.status === "ambiguous" && selected == null) {
    throw new LocalDateTimeResolutionError(
      "AMBIGUOUS_LOCAL_TIME",
      "这个出生时间在当地夏令时回拨时出现过两次，请选择第一次或第二次。",
    );
  }

  const effectiveOffsetMinutes =
    selected ?? assessment.possibleOffsetsMinutes[0];
  if (!assessment.possibleOffsetsMinutes.includes(effectiveOffsetMinutes)) {
    throw new LocalDateTimeResolutionError(
      "OFFSET_MISMATCH",
      "所选 UTC 偏移与该出生日期、时间和地点不一致，请重新选择。",
    );
  }

  const local = parseLocalDateTime(input.date, input.time);
  const localAsUtc = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    local.second,
  );
  return {
    effectiveOffsetMinutes,
    instantUtc: new Date(
      localAsUtc - effectiveOffsetMinutes * 60_000,
    ).toISOString(),
  };
}

export function resolveCalculatedLocalDateTime(input: {
  localDateTime: string;
  timezone: string;
}): CalculatedLocalDateTimeResolution {
  const initial = parseCombinedLocalDateTime(input.localDateTime);

  for (let addedMinutes = 0; addedMinutes <= 180; addedMinutes += 1) {
    const candidate = addLocalMinutes(initial, addedMinutes);
    const date = formatLocalDate(candidate);
    const time = formatLocalTime(candidate);
    const assessment = assessLocalDateTime({ date, time, timezone: input.timezone });
    if (assessment.status === "invalid_timezone") {
      throw new LocalDateTimeResolutionError(
        "INVALID_TIMEZONE",
        `无法解析时区：${input.timezone}`,
      );
    }
    if (assessment.status === "nonexistent") continue;

    const selectedOffsetMinutes = assessment.status === "ambiguous"
      ? Math.max(...assessment.possibleOffsetsMinutes)
      : assessment.possibleOffsetsMinutes[0];
    const resolution = resolveLocalDateTime({
      date,
      time,
      timezone: input.timezone,
      selectedOffsetMinutes,
    });
    return {
      ...resolution,
      resolvedLocalDateTime: `${date} ${time}`,
      resolutionPolicy:
        addedMinutes > 0
          ? "next_valid_after_gap"
          : assessment.status === "ambiguous"
            ? "earlier_fold"
            : "exact",
    };
  }

  throw new LocalDateTimeResolutionError(
    "NONEXISTENT_LOCAL_TIME",
    `计算边界在 ${input.timezone} 中连续三小时无法对应真实时刻。`,
  );
}

export function formatInstantInTimeZone(
  instant: Date | string,
  timezone: string,
): string {
  const date = typeof instant === "string" ? new Date(instant) : instant;
  if (Number.isNaN(date.getTime())) throw new RangeError("无法解析 UTC 时刻。");
  const local = formatLocalParts(date, timezone);
  return `${formatLocalDate(local)} ${formatLocalTime(local)}`;
}

function parseLocalDateTime(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second = 0] = time.split(":").map(Number);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    !Number.isInteger(second)
  ) {
    throw new Error("Invalid local date-time.");
  }
  return { year, month, day, hour, minute, second };
}

function getOffsetMinutesAt(date: Date, timezone: string) {
  const local = formatLocalParts(date, timezone);
  const localAsUtc = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    local.second,
  );
  return Math.round((localAsUtc - date.getTime()) / 60_000);
}

function formatLocalParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
    second: value("second"),
  };
}

function sameLocalMinute(
  left: ReturnType<typeof formatLocalParts>,
  right: ReturnType<typeof parseLocalDateTime>,
) {
  return (
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day &&
    left.hour === right.hour &&
    left.minute === right.minute &&
    left.second === right.second
  );
}

function parseCombinedLocalDateTime(value: string) {
  const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(value);
  if (!match) throw new RangeError(`无法解析当地日期时间：${value}`);
  return parseLocalDateTime(match[1], match[2]);
}

function addLocalMinutes(
  input: ReturnType<typeof parseLocalDateTime>,
  minutes: number,
) {
  const date = new Date(Date.UTC(
    input.year,
    input.month - 1,
    input.day,
    input.hour,
    input.minute + minutes,
    input.second,
  ));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  };
}

function formatLocalDate(input: ReturnType<typeof parseLocalDateTime>) {
  return `${input.year}-${pad(input.month)}-${pad(input.day)}`;
}

function formatLocalTime(input: ReturnType<typeof parseLocalDateTime>) {
  return `${pad(input.hour)}:${pad(input.minute)}:${pad(input.second)}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

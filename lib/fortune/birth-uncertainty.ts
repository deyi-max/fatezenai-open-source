import { Solar, type EightChar } from "lunar-javascript";
import {
  calculateTrueSolarCalibration,
  generateBaziBase,
} from "@/lib/fortune/bazi";
import { normalizeBirthGender } from "@/lib/fortune/birth-input-reliability";
import { assessLocalDateTime } from "@/lib/fortune/local-date-time";
import {
  calculateLuckCycleStart,
  selectLuckCycleAtZonedLocalDateTime,
} from "@/lib/fortune/luck-cycle";
import type { FortuneBirthInput } from "@/lib/fortune/types";
import { generateZiweiBase } from "@/lib/fortune/ziwei";

export type ResolvedFortuneBirthInput = FortuneBirthInput & {
  birthTime: string;
  birthTimeUnknown: false;
  birthUtcOffsetMinutes: number;
  gender: "male" | "female";
};

export type BirthUncertaintyEnvelope = {
  status: "exact" | "range" | "unresolvable";
  candidateCount: number;
  candidateKeys: string[];
  candidates: ResolvedFortuneBirthInput[];
  stable: {
    yearPillar?: string;
    monthPillar?: string;
    dayPillar?: string;
    dayMaster?: string;
  };
  candidateSets: {
    birthTimes: string[];
    birthUtcOffsetMinutes: number[];
    genders: Array<"male" | "female">;
    ziweiTimeIndexes: number[];
    yearPillars: string[];
    monthPillars: string[];
    dayPillars: string[];
    hourPillars: string[];
    dayMasters: string[];
  };
  ziweiCandidateSets: {
    mingGongBranches: string[];
    shenGongBranches: string[];
    wuxingJuNames: string[];
  };
  omittedFields: Array<"birthTime" | "gender">;
  canGenerateSingleCompleteChart: boolean;
  coverage: {
    strategy: "exact_input" | "all_local_minutes_structural_deduplication";
    examinedLocalMinutes: number;
    rawResolvedInputCount: number;
    distinctStructuralCandidateCount: number;
    excludesFromStability: ["luckCycleStart"];
  };
};

type CalculatedCandidate = {
  input: ResolvedFortuneBirthInput;
  yearPillar: string;
  monthPillar: string;
  dayPillar: string;
  hourPillar: string;
  dayMaster: string;
  ziweiTimeIndex: number;
  mingGongBranch: string;
  shenGongBranch: string;
  wuxingJuName: string;
};

export function buildBirthUncertaintyEnvelope(
  input: FortuneBirthInput,
  referenceDate = new Date(),
): BirthUncertaintyEnvelope {
  const timeUnknown = input.birthTimeUnknown || !input.birthTime;
  const genderUnknown = normalizeBirthGender(input.gender) === null;
  const omittedFields: BirthUncertaintyEnvelope["omittedFields"] = [];
  if (timeUnknown) omittedFields.push("birthTime");
  if (genderUnknown) omittedFields.push("gender");

  const enumeration = enumerateCandidatesWithCoverage(input);
  const { candidates } = enumeration;

  const calculated = candidates.map((candidate) =>
    calculateCandidate(candidate, referenceDate),
  );
  const candidateSets = {
    birthTimes: unique(calculated.map(({ input: candidate }) => candidate.birthTime)),
    birthUtcOffsetMinutes: unique(
      calculated.map(({ input: candidate }) => candidate.birthUtcOffsetMinutes),
    ),
    genders: unique(calculated.map(({ input: candidate }) => candidate.gender)),
    ziweiTimeIndexes: unique(calculated.map((candidate) => candidate.ziweiTimeIndex)),
    yearPillars: unique(calculated.map((candidate) => candidate.yearPillar)),
    monthPillars: unique(calculated.map((candidate) => candidate.monthPillar)),
    dayPillars: unique(calculated.map((candidate) => candidate.dayPillar)),
    hourPillars: unique(calculated.map((candidate) => candidate.hourPillar)),
    dayMasters: unique(calculated.map((candidate) => candidate.dayMaster)),
  };
  const stable = {
    ...stableField("yearPillar", candidateSets.yearPillars),
    ...stableField("monthPillar", candidateSets.monthPillars),
    ...stableField("dayPillar", candidateSets.dayPillars),
    ...stableField("dayMaster", candidateSets.dayMasters),
  };
  const isExact = omittedFields.length === 0 && candidates.length === 1;

  return {
    status: candidates.length === 0 ? "unresolvable" : isExact ? "exact" : "range",
    candidateCount: candidates.length,
    candidateKeys: candidates.map(candidateKey),
    candidates,
    stable,
    candidateSets,
    ziweiCandidateSets: {
      mingGongBranches: unique(calculated.map((candidate) => candidate.mingGongBranch)),
      shenGongBranches: unique(calculated.map((candidate) => candidate.shenGongBranch)),
      wuxingJuNames: unique(calculated.map((candidate) => candidate.wuxingJuName)),
    },
    omittedFields,
    canGenerateSingleCompleteChart: isExact,
    coverage: {
      strategy: timeUnknown
        ? "all_local_minutes_structural_deduplication"
        : "exact_input",
      examinedLocalMinutes: enumeration.examinedLocalMinutes,
      rawResolvedInputCount: enumeration.rawResolvedInputCount,
      distinctStructuralCandidateCount: candidates.length,
      excludesFromStability: ["luckCycleStart"],
    },
  };
}

export function enumerateBirthInputCandidates(
  input: FortuneBirthInput,
): ResolvedFortuneBirthInput[] {
  return enumerateCandidatesWithCoverage(input).candidates;
}

export function enumerateDailyBirthInputCandidates(
  input: FortuneBirthInput,
  localDateTime: string,
  timeZone: string,
  instantUtc?: string,
): ResolvedFortuneBirthInput[] {
  return enumerateCandidatesWithCoverage(input, {
    localDateTime,
    timeZone,
    instantUtc,
  }).candidates;
}

function enumerateCandidatesWithCoverage(
  input: FortuneBirthInput,
  luckCycleAt?: {
    localDateTime: string;
    timeZone: string;
    instantUtc?: string;
  },
): {
  candidates: ResolvedFortuneBirthInput[];
  examinedLocalMinutes: number;
  rawResolvedInputCount: number;
} {
  const timeUnknown = input.birthTimeUnknown || !input.birthTime;
  const normalizedGender = normalizeBirthGender(input.gender);
  const birthTimes = timeUnknown
    ? allClockMinutes()
    : [input.birthTime as string];
  const genders: Array<"male" | "female"> = normalizedGender === null
    ? ["male", "female"]
    : [normalizedGender];
  const candidates: ResolvedFortuneBirthInput[] = [];
  const structuralKeys = new Set<string>();
  let rawResolvedInputCount = 0;

  for (const birthTime of birthTimes) {
    const assessment = assessLocalDateTime({
      date: input.birthDate,
      time: birthTime,
      timezone: input.timezone,
    });
    if (assessment.status === "invalid_timezone") {
      throw new RangeError(`无法解析出生时区：${input.timezone}`);
    }
    if (assessment.status === "nonexistent") continue;

    if (
      !timeUnknown &&
      input.birthUtcOffsetMinutes != null &&
      !assessment.possibleOffsetsMinutes.includes(input.birthUtcOffsetMinutes)
    ) {
      throw new RangeError("所选 UTC 偏移与出生日期、时间和地点不一致。");
    }

    for (const gender of genders) {
      for (const offset of assessment.possibleOffsetsMinutes) {
        rawResolvedInputCount += 1;
        const candidate: ResolvedFortuneBirthInput = {
          ...input,
          birthTime,
          birthTimeUnknown: false,
          birthUtcOffsetMinutes: offset,
          gender,
        };
        const key = timeUnknown
          ? structuralCandidateKey(candidate, luckCycleAt)
          : candidateKey(candidate);
        if (structuralKeys.has(key)) continue;
        structuralKeys.add(key);
        candidates.push(candidate);
      }
    }
  }

  return {
    candidates,
    examinedLocalMinutes: birthTimes.length,
    rawResolvedInputCount,
  };
}

function calculateCandidate(
  input: ResolvedFortuneBirthInput,
  referenceDate: Date,
): CalculatedCandidate {
  const { bazi } = generateBaziBase(input, referenceDate);
  const { ziwei } = generateZiweiBase(input);
  const effectiveTime = bazi.calendar.trueSolarTime ?? input.birthTime;

  return {
    input,
    yearPillar: pillarName(bazi.pillars.year),
    monthPillar: pillarName(bazi.pillars.month),
    dayPillar: pillarName(bazi.pillars.day),
    hourPillar: pillarName(bazi.pillars.hour),
    dayMaster: bazi.dayMaster.stem,
    ziweiTimeIndex: hourToZiweiTimeIndex(Number(effectiveTime.split(":")[0])),
    mingGongBranch: ziwei.mingGongBranch ?? ziwei.mingGong,
    shenGongBranch: ziwei.shenGongBranch ?? ziwei.shenGong,
    wuxingJuName: ziwei.wuxingJuName,
  };
}

function pillarName(pillar: { stem: string; branch: string } | null) {
  if (!pillar) throw new RangeError("完整候选必须能生成时柱。");
  return `${pillar.stem}${pillar.branch}`;
}

function hourToZiweiTimeIndex(hour: number) {
  return hour === 23 ? 12 : Math.floor((hour + 1) / 2);
}

function candidateKey(candidate: ResolvedFortuneBirthInput) {
  return [
    candidate.birthDate,
    candidate.birthTime,
    candidate.birthUtcOffsetMinutes,
    candidate.gender,
  ].join("|");
}

function structuralCandidateKey(
  candidate: ResolvedFortuneBirthInput,
  luckCycleAt?: {
    localDateTime: string;
    timeZone: string;
    instantUtc?: string;
  },
) {
  const calibration = calculateTrueSolarCalibration({
    birthDate: candidate.birthDate,
    birthTime: candidate.birthTime,
    birthTimeUnknown: false,
    birthUtcOffsetMinutes: candidate.birthUtcOffsetMinutes,
    longitude: candidate.longitude ?? null,
    timezone: candidate.timezone,
  });
  const adjustedDate = calibration.adjustedDate ?? candidate.birthDate;
  const adjustedTime = calibration.trueSolarTime ?? candidate.birthTime;
  const [year, month, day] = adjustedDate.split("-").map(Number);
  const [hour, minute] = adjustedTime.split(":").map(Number);
  const eightChar = Solar.fromYmdHms(
    year,
    month,
    day,
    hour,
    minute,
    0,
  ).getLunar().getEightChar();
  const activeLuckCycleSegment = luckCycleAt
    ? resolveLuckCycleSegment(
        eightChar,
        candidate.gender,
        candidate.timezone,
        luckCycleAt.localDateTime,
        luckCycleAt.timeZone,
        luckCycleAt.instantUtc,
      )
    : null;

  return [
    candidate.gender,
    candidate.birthUtcOffsetMinutes,
    adjustedDate,
    hourToZiweiTimeIndex(hour),
    `${eightChar.getYearGan()}${eightChar.getYearZhi()}`,
    `${eightChar.getMonthGan()}${eightChar.getMonthZhi()}`,
    `${eightChar.getDayGan()}${eightChar.getDayZhi()}`,
    `${eightChar.getTimeGan()}${eightChar.getTimeZhi()}`,
    activeLuckCycleSegment,
  ].join("|");
}

function resolveLuckCycleSegment(
  eightChar: EightChar,
  gender: "male" | "female",
  birthTimeZone: string,
  localDateTime: string,
  timeZone: string,
  instantUtc?: string,
) {
  const start = calculateLuckCycleStart(
    eightChar,
    gender === "female" ? 0 : 1,
  );
  const cycles = Array.from({ length: 8 }, (_, index) => ({
    index,
    startYear: start.year + index * 10,
    endYear: start.year + index * 10 + 9,
  }));
  return selectLuckCycleAtZonedLocalDateTime(
    cycles,
    start.localDateTime,
    birthTimeZone,
    localDateTime,
    timeZone,
    instantUtc,
  )?.index ?? "none";
}

function allClockMinutes() {
  return Array.from({ length: 24 * 60 }, (_, minuteOfDay) => {
    const hour = Math.floor(minuteOfDay / 60);
    const minute = minuteOfDay % 60;
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  });
}

function unique<T extends string | number>(values: T[]): T[] {
  return [...new Set(values)];
}

function stableField<Key extends string, Value>(
  key: Key,
  values: Value[],
): Partial<Record<Key, Value>> {
  return values.length === 1 ? { [key]: values[0] } as Record<Key, Value> : {};
}

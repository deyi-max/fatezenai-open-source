import {
  enumerateDailyBirthInputCandidates,
  type ResolvedFortuneBirthInput,
} from "@/lib/fortune/birth-uncertainty";
import { generateNatalChart } from "@/lib/fortune/generate-natal-chart";
import type { FortuneBirthInput } from "@/lib/fortune/types";
import { generateAccountDailyReading } from "@/lib/readings/daily-account-reading";
import type { DailyPosture } from "@/lib/readings/types";

export type DailyUncertaintyEnvelope = {
  status: "exact" | "consensus" | "divergent" | "unresolvable";
  candidateCount: number;
  postures: DailyPosture[];
  scoreRange: { min: number; max: number } | null;
  consensus: {
    posture: DailyPosture;
    firstAction: string;
    firstAvoid: string;
  } | null;
  omittedFactors: string[];
  canIssueSinglePersonalizedToday: boolean;
};

export function buildDailyUncertaintyEnvelope(input: {
  birth: FortuneBirthInput;
  localDateTime: string;
  timeZone: string;
  instantUtc?: string;
}): DailyUncertaintyEnvelope {
  const candidates = enumerateDailyBirthInputCandidates(
    input.birth,
    input.localDateTime,
    input.timeZone,
    input.instantUtc,
  );
  if (candidates.length === 0) {
    return {
      status: "unresolvable",
      candidateCount: 0,
      postures: [],
      scoreRange: null,
      consensus: null,
      omittedFactors: omittedFactors(input.birth),
      canIssueSinglePersonalizedToday: false,
    };
  }

  const outcomes = candidates.map((candidate, index) =>
    calculateCandidateOutcome(
      candidate,
      index,
      input.localDateTime,
      input.timeZone,
      input.instantUtc,
    ),
  );
  const postures = unique(outcomes.map((outcome) => outcome.posture));
  const scores = outcomes.map((outcome) => outcome.score);
  const firstActions = unique(outcomes.map((outcome) => outcome.firstAction));
  const firstAvoids = unique(outcomes.map((outcome) => outcome.firstAvoid));
  const isExact = candidates.length === 1 && !input.birth.birthTimeUnknown && Boolean(input.birth.gender);
  const hasConsensus =
    postures.length === 1 &&
    firstActions.length === 1 &&
    firstAvoids.length === 1;
  const consensus = hasConsensus
    ? {
        posture: postures[0],
        firstAction: firstActions[0],
        firstAvoid: firstAvoids[0],
      }
    : null;

  return {
    status: isExact ? "exact" : hasConsensus ? "consensus" : "divergent",
    candidateCount: candidates.length,
    postures,
    scoreRange: { min: Math.min(...scores), max: Math.max(...scores) },
    consensus,
    omittedFactors: omittedFactors(input.birth),
    canIssueSinglePersonalizedToday: isExact,
  };
}

function calculateCandidateOutcome(
  birth: ResolvedFortuneBirthInput,
  index: number,
  localDateTime: string,
  timeZone: string,
  instantUtc?: string,
) {
  const referenceDate = instantUtc
    ? new Date(instantUtc)
    : new Date(`${localDateTime.slice(0, 10)}T12:00:00.000Z`);
  const chart = generateNatalChart({
    birthProfileId: `uncertainty-candidate-${index}`,
    birth,
    referenceDate,
  });
  const reading = generateAccountDailyReading({
    chart,
    localDateTime,
    instantUtc,
    timeZone,
    hasFullAccess: true,
  });
  if (!reading.full) throw new Error("候选 Today 缺少完整结果。");
  return {
    posture: reading.full.decisionMode.posture,
    score: reading.full.overall.score,
    firstAction: reading.full.do[0] ?? "",
    firstAvoid: reading.full.avoid[0] ?? "",
  };
}

function omittedFactors(birth: FortuneBirthInput) {
  const factors: string[] = [];
  if (birth.birthTimeUnknown || !birth.birthTime) {
    factors.push("hour_pillar", "single_ziwei_chart", "single_five_element_balance", "single_luck_cycle_start");
  }
  if (!birth.gender) {
    factors.push("single_luck_cycle_direction", "gender_dependent_ziwei_fields");
  }
  return factors;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

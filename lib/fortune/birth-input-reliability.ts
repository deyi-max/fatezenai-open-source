import type { FortuneBirthInput, NatalChart } from "@/lib/fortune/types";

export type BirthInputReliabilityIssue =
  | "birth_time_unknown"
  | "gender_unknown";

export class IncompleteBirthDetailsError extends RangeError {
  readonly code = "BIRTH_DETAILS_REQUIRED";

  constructor(readonly issues: BirthInputReliabilityIssue[]) {
    super(buildIncompleteMessage(issues));
    this.name = "IncompleteBirthDetailsError";
  }

  get diagnostic() {
    return {
      issues: this.issues,
      omittedModules: ["hour_pillar", "ziwei", "luck_cycles", "personalized_today"],
      handling: "no_silent_imputation",
    } as const;
  }
}

export class InvalidBirthGenderError extends RangeError {
  readonly code = "INVALID_BIRTH_GENDER";

  constructor(readonly rawValue: unknown) {
    super("排盘性别只能选择男或女，不能使用未知文本代替。");
    this.name = "InvalidBirthGenderError";
  }
}

export class IneligibleNatalChartError extends RangeError {
  readonly code = "NATAL_CHART_NOT_EXACT";

  constructor(message = "当前命盘缺少可验证的出生时间或排盘性别，不能生成单一 Today 判断。") {
    super(message);
    this.name = "IneligibleNatalChartError";
  }
}

export function normalizeBirthGender(value: unknown): FortuneBirthInput["gender"] {
  if (value == null || value === "") return null;
  if (value === "male" || value === "男") return "male";
  if (value === "female" || value === "女") return "female";
  throw new InvalidBirthGenderError(value);
}

export function getBirthInputReliabilityIssues(
  input: Pick<FortuneBirthInput, "birthTime" | "birthTimeUnknown" | "gender">,
): BirthInputReliabilityIssue[] {
  const issues: BirthInputReliabilityIssue[] = [];
  if (input.birthTimeUnknown || !input.birthTime) issues.push("birth_time_unknown");
  if (!input.gender) issues.push("gender_unknown");
  return issues;
}

export function assertExactBirthDetails(
  input: Pick<FortuneBirthInput, "birthTime" | "birthTimeUnknown" | "gender">,
): asserts input is typeof input & { birthTime: string; birthTimeUnknown: false; gender: "male" | "female" } {
  const issues = getBirthInputReliabilityIssues(input);
  if (issues.length > 0) throw new IncompleteBirthDetailsError(issues);
}

export function assertNatalChartEligibleForDaily(chart: NatalChart): void {
  if (
    chart.ziwei.calculationStatus !== "exact" ||
    chart.ziwei.palaces.length !== 12 ||
    chart.palace.length !== 12 ||
    chart.bazi.pillars.hour === null ||
    chart.timingBase.luckCycles.length === 0
  ) {
    throw new IneligibleNatalChartError();
  }
}

function buildIncompleteMessage(issues: BirthInputReliabilityIssue[]) {
  if (issues.length === 2) {
    return "出生时间和排盘性别尚未确认。为避免用正午或男性代替真实资料，系统不会生成单一完整命盘。";
  }
  if (issues.includes("birth_time_unknown")) {
    return "出生时间尚未确认。为避免把正午盘伪装成你的命盘，系统不会生成单一完整命盘。";
  }
  return "排盘性别尚未确认。为避免默认按男性排盘，系统不会生成单一完整命盘。";
}

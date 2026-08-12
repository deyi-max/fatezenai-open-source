export const DAILY_POSTURES = ["advance", "observe", "adjust", "consolidate"] as const;

export type DailyPosture = (typeof DAILY_POSTURES)[number];

export type DailyPreviewJson = {
  date: string;
  keyword: string;
  oneLine: string;
  shortAdvice: string;
  riskHint: string;
  unlockPrompt: string;
  previewDimension: DailyPreviewDimension;
  timing?: DailyTimingJson;
};

export type DailyPreviewDimension = {
  key: "career" | "wealth" | "relationship" | "self";
  title: string;
  status: "偏稳" | "偏强" | "偏压" | "偏散" | "需收束";
  signal: number;
  summary: string;
  suggestion: string;
  risk: string;
  suitableActions: string[];
};

export type DailyTimingJson = {
  solarDate: string;
  lunarDate: string;
  timeZone?: string;
  snapshotLocalDateTime?: string;
  segmentStartLocalDateTime?: string;
  segmentEndLocalDateTimeExclusive?: string;
  segmentKey?: string;
  hasIntradayTransition?: boolean;
  yearPillar: string;
  monthPillar: string;
  dayPillar: string;
  yearTenGod: string;
  monthTenGod: string;
  dayTenGod: string;
  yearRelationToDayMaster: string;
  monthRelationToDayMaster: string;
  dayRelationToDayMaster: string;
  annualTheme: string;
  currentLuckCycle: {
    pillar: string;
    ageRange: string;
    tenGod: string;
    elementRelation: string;
  } | null;
  influenceScores?: {
    luckCycle: number;
    year: number;
    month: number;
    day: number;
    total: number;
  };
  timingSummary: string;
};

export type DailyGlossaryTerm = {
  term: string;
  value: string;
  shortExplanation: string;
  source: "bazi" | "ziwei" | "five_elements" | "solar_time" | "timing";
};

export type DailySignalJson = {
  strength: number | null;
  label: "低" | "中" | "高" | "中偏稳" | "中偏强";
  confidence: number;
  confidenceReasons: string[];
};

export type DailyActionJson = {
  firstAction: string;
  avoidAction: string;
  decisionTempo: "快推" | "稳推" | "观察" | "调整" | "适度收敛";
  communicationStyle: string;
};

export type DailyDimensionJson = {
  key: "career" | "wealth" | "relationship" | "self";
  title: string;
  status: DailyPreviewDimension["status"];
  signal: number;
  summary: string;
  suggestion: string;
  risk: string;
  suitableActions: string[];
};

export type DailyStructuredBasisJson = {
  dayMaster: string;
  natalElementProfile: Record<string, number>;
  luckCycle?: string;
  annualPillar: string;
  monthlyPillar: string;
  dailyPillar: string;
  dailyTenGod: string;
  elementAdjustment: string[];
  ziweiReferences: string[];
  factorScores?: DailyTimingJson["influenceScores"];
  explanation: string;
};

export type DailyHistoryAccessJson = {
  canSelectDate: boolean;
  selectedDate: string;
  minSelectableDate: string;
  maxSelectableDate: string;
  pastLookbackDays: number;
  futureLookaheadDays: 0;
  dateMode: "past" | "today" | "future";
  blockedReason?: "future_not_supported" | "outside_history_range";
};

export type DailyShareCardJson = {
  title: string;
  subtitle: string;
  imageUrl?: string;
  imageGeneratedAt?: string;
  template: "jade_mist_v1";
  privacyLevel: "safe_public";
  includedSections: string[];
};

export type DailyFullJson = {
  date: string;
  theme: string;
  keyword: string;
  signal?: DailySignalJson;
  action?: DailyActionJson;
  dimensions?: DailyDimensionJson[];
  yiJi?: {
    suitable: string[];
    avoid: string[];
  };
  structuredBasis?: DailyStructuredBasisJson;
  historyAccess?: DailyHistoryAccessJson;
  shareCard?: DailyShareCardJson;
  lockedSections?: string[];
  generatedAt?: string;
  overall: {
    score: number;
    summary: string;
    energyPattern: string;
  };
  career: {
    score: number;
    reading: string;
    bestAction: string;
    avoidAction: string;
  };
  love: {
    score: number;
    reading: string;
    bestAction: string;
    avoidAction: string;
  };
  wealth: {
    score: number;
    reading: string;
    bestAction: string;
    avoidAction: string;
  };
  self: {
    score: number;
    reading: string;
    bestAction: string;
    avoidAction: string;
  };
  do: string[];
  avoid: string[];
  luckyColor: string;
  riskReminder: string;
  decisionMode: {
    posture: DailyPosture;
    reason: string;
  };
  calibrationHints: string[];
  basis: Array<{ label: string; content: string }>;
  glossaryTerms?: DailyGlossaryTerm[];
  timing: DailyTimingJson;
};

export type AccountDailyReading = {
  id?: string;
  readingDate: string;
  accessLevel: "preview" | "full";
  preview: DailyPreviewJson;
  full: DailyFullJson | null;
  generationSource: string;
  engineVersion: string;
};

export type ElementKey = "wood" | "fire" | "earth" | "metal" | "water";
export type Polarity = "yang" | "yin";
export type BirthGender = "male" | "female";

export type FortuneBirthInput = {
  birthDate: string;
  birthTime: string | null;
  birthTimeUnknown: boolean;
  birthUtcOffsetMinutes?: number | null;
  birthPlace: string | null;
  birthPlaceFormatted?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone: string;
  gender: BirthGender | null;
  focusArea: "career" | "love" | "wealth" | "self";
};

export type Pillar = {
  stem: string;
  branch: string;
  stemElement: ElementKey;
  branchElement: ElementKey;
  polarity: Polarity;
  tenGod: string | null;
};

export type BaziJson = {
  calendar: {
    solarDate: string;
    lunarDate: string | null;
    isLeapMonth: boolean | null;
    timezone: string;
    birthPlaceFormatted?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    originalBirthTime?: string | null;
    birthUtcOffsetMinutes?: number | null;
    birthInstantUtc?: string | null;
    adjustedSolarDate?: string | null;
    trueSolarTime?: string | null;
    trueSolarOffsetMinutes?: number | null;
    trueSolarMethod?:
      | "apparent_solar_time_v3"
      | "longitude_offset_v2"
      | "longitude_offset_v1"
      | "none";
    timeCalibrationNotes?: string[];
  };
  pillars: {
    year: Pillar;
    month: Pillar;
    day: Pillar;
    hour: Pillar | null;
  };
  dayMaster: {
    stem: string;
    element: ElementKey;
    polarity: Polarity;
    strengthLevel: "weak" | "balanced" | "strong";
  };
  hiddenStems: Array<{
    pillar: "year" | "month" | "day" | "hour";
    branch: string;
    stems: Array<{
      stem: string;
      element: ElementKey;
      tenGod: string;
      weight: "main" | "middle" | "residual";
    }>;
  }>;
  season: {
    monthBranch: string;
    monthCommandElement: ElementKey;
    seasonElement: ElementKey;
    dayMasterSupport: "supported" | "drained" | "controlled" | "neutral";
  };
};

export type FiveElementsJson = {
  scores: Record<ElementKey, number>;
  scoreMethod?: "visible_stems_hidden_stems_season_v2" | "legacy_equal_pillars_v1";
  dominant: ElementKey[];
  weak: ElementKey[];
  balanced: boolean;
  favorable: ElementKey[];
  unfavorable: ElementKey[];
  notes: string[];
};

export type TenGodsJson = {
  byPillar: {
    year: string | null;
    month: string | null;
    day: string | null;
    hour: string | null;
  };
  byHiddenStem: Array<{
    pillar: "year" | "month" | "day" | "hour";
    branch: string;
    stem: string;
    tenGod: string;
    weight: "main" | "middle" | "residual";
  }>;
  distribution: Record<string, number>;
  dominantGods: string[];
  missingGods: string[];
  interpretationKeys: string[];
  structureSummary: {
    output: number;
    wealth: number;
    authority: number;
    resource: number;
    peer: number;
  };
};

export type ZiweiPalace = {
  name: string;
  earthlyBranch: string;
  heavenlyStem: string;
  mainStars: string[];
  assistantStars: string[];
  maleficStars: string[];
  allStars: Array<{
    name: string;
    type: "major" | "minor" | "adjective" | string;
    brightness?: string;
    mutagen?: string;
    scope?: string;
  }>;
  brightnessNotes: string[];
  isMingGong: boolean;
  isShenGong: boolean;
  oppositePalace: string;
  triadPalaces: string[];
  lifeStage: {
    changsheng12: string | null;
    boshi12: string | null;
    jiangqian12: string | null;
    suiqian12: string | null;
  };
  decadal: {
    startAge: number | null;
    endAge: number | null;
    heavenlyStem: string | null;
    earthlyBranch: string | null;
  };
};

export type ZiweiJson = {
  calculationStatus: "exact";
  mingGong: string;
  shenGong: string;
  mingGongBranch?: string;
  shenGongBranch?: string;
  mingGongMainStars?: string[];
  shenGongMainStars?: string[];
  soulStar: string | null;
  bodyStar: string | null;
  wuxingJuName: string;
  palaces: ZiweiPalace[];
  mainStars: Array<{
    name: string;
    palace: string;
    brightness?: string;
  }>;
  palaceGroups: {
    mingTriad: string[];
    shenTriad: string[];
  };
};

export type SihuaJson = {
  huaLu: { star: string; palace: string } | null;
  huaQuan: { star: string; palace: string } | null;
  huaKe: { star: string; palace: string } | null;
  huaJi: { star: string; palace: string } | null;
};

export type PatternJson = {
  ruleVersion?: string;
  baziPatterns: string[];
  ziweiPatterns: string[];
  riskPatterns: string[];
  strengthPatterns: string[];
  confidence: "low" | "medium" | "high";
  notes: string[];
};

export type TimingBaseJson = {
  referenceDate?: string;
  yearBoundary?: "lichun";
  luckCycleStart?: {
    method: "three-days-per-year-second-ratio-v1";
    localDateTime: string;
    offset: {
      years: number;
      months: number;
      days: number;
      hours: number;
      minutes: number;
    };
    ageConvention: "traditional_nominal_year";
  };
  luckCycles: Array<{
    startAge: number;
    endAge: number;
    startYear: number | null;
    endYear: number | null;
    stem: string;
    branch: string;
    tenGod: string;
    elementRelation: string;
  }>;
  currentLuckCycle: {
    startAge: number;
    endAge: number;
    startYear: number | null;
    endYear: number | null;
    pillar: string;
    tenGod: string;
    elementRelation: string;
  } | null;
  currentYear: {
    year: number;
    pillar: string;
    relationToDayMaster: string;
  };
  annualFlows: Array<{
    year: number;
    pillar: string;
    stem: string;
    branch: string;
    tenGod: string;
    elementRelation: string;
    theme: string;
  }>;
};

export type NatalUserFacingZh = {
  summary: string;
  personality: string;
  strengths: string[];
  pitfalls: string[];
  career: {
    direction: string;
    suitableModes: string[];
    warnings: string[];
  };
  wealth: {
    pattern: string;
    strengths: string[];
    risks: string[];
  };
  love: {
    pattern: string;
    needs: string[];
    risks: string[];
  };
  relationships: {
    socialStyle: string;
    collaborationStyle: string;
    warnings: string[];
  };
  self: {
    innerDrive: string;
    stressPattern: string;
    recoveryAdvice: string;
  };
  currentYearBrief: {
    year: number;
    theme: string;
    opportunities: string[];
    cautions: string[];
  };
  disclaimer: string;
  calibration?: {
    birthPlace: string | null;
    latitude: number | null;
    longitude: number | null;
    originalBirthTime: string | null;
    birthUtcOffsetMinutes: number | null;
    birthInstantUtc: string | null;
    adjustedSolarDate?: string | null;
    trueSolarTime: string | null;
    trueSolarOffsetMinutes: number | null;
    trueSolarMethod:
      | "apparent_solar_time_v3"
      | "longitude_offset_v2"
      | "longitude_offset_v1"
      | "none";
    notes: string[];
  };
};

export type NatalChart = {
  id?: string;
  birthProfileId: string;
  bazi: BaziJson;
  ziwei: ZiweiJson;
  fiveElements: FiveElementsJson;
  tenGods: TenGodsJson;
  palace: ZiweiPalace[];
  sihua: SihuaJson;
  pattern: PatternJson;
  timingBase: TimingBaseJson;
  userFacingZh: NatalUserFacingZh;
  engineVersion: string;
  generationSource: string;
};

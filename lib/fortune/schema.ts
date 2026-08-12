import { z } from "zod";

export const natalChartSchema = z.object({
  birthProfileId: z.string().min(1),
  bazi: z.object({
    calendar: z.object({
      solarDate: z.string(),
      timezone: z.string().min(1),
      originalBirthTime: z.string().nullable().optional(),
      birthUtcOffsetMinutes: z.number().int().nullable().optional(),
      birthInstantUtc: z.string().datetime().nullable().optional(),
      adjustedSolarDate: z.string().nullable().optional(),
      trueSolarTime: z.string().nullable().optional(),
      trueSolarOffsetMinutes: z.number().int().nullable().optional(),
      trueSolarMethod: z
        .enum([
          "apparent_solar_time_v3",
          "longitude_offset_v2",
          "longitude_offset_v1",
          "none",
        ])
        .optional(),
    }),
    pillars: z.object({
      year: z.object({ stem: z.string(), branch: z.string() }),
      month: z.object({ stem: z.string(), branch: z.string() }),
      day: z.object({ stem: z.string(), branch: z.string() }),
      hour: z.object({ stem: z.string(), branch: z.string() }).nullable(),
    }),
    dayMaster: z.object({
      stem: z.string(),
      element: z.string(),
      strengthLevel: z.string(),
    }),
    hiddenStems: z.array(
      z.object({
        pillar: z.enum(["year", "month", "day", "hour"]),
        branch: z.string(),
        stems: z.array(
          z.object({
            stem: z.string(),
            element: z.string(),
            tenGod: z.string(),
            weight: z.enum(["main", "middle", "residual"]),
          }),
        ),
      }),
    ),
    season: z.object({
      monthBranch: z.string(),
      monthCommandElement: z.string(),
      seasonElement: z.string(),
      dayMasterSupport: z.string(),
    }),
  }),
    ziwei: z.object({
      calculationStatus: z.literal("exact"),
      mingGong: z.string().min(1),
      shenGong: z.string().min(1),
      mingGongBranch: z.string(),
      shenGongBranch: z.string(),
      mingGongMainStars: z.array(z.string()),
      shenGongMainStars: z.array(z.string()),
    soulStar: z.string().nullable(),
    bodyStar: z.string().nullable(),
    palaces: z
      .array(
        z.object({
          name: z.string().min(1),
          allStars: z.array(z.object({ name: z.string(), type: z.string() })),
          oppositePalace: z.string(),
          triadPalaces: z.array(z.string()),
        }),
      )
      .length(12),
    palaceGroups: z.object({
      mingTriad: z.array(z.string()),
      shenTriad: z.array(z.string()),
    }),
  }),
    fiveElements: z.object({
      scoreMethod: z.enum(["visible_stems_hidden_stems_season_v2", "legacy_equal_pillars_v1"]).optional(),
    scores: z.object({
      wood: z.number(),
      fire: z.number(),
      earth: z.number(),
      metal: z.number(),
      water: z.number(),
    }),
  }),
  tenGods: z.object({
    byHiddenStem: z.array(
      z.object({
        pillar: z.enum(["year", "month", "day", "hour"]),
        branch: z.string(),
        stem: z.string(),
        tenGod: z.string(),
        weight: z.enum(["main", "middle", "residual"]),
      }),
    ),
    distribution: z.record(z.string(), z.number()),
    structureSummary: z.object({
      output: z.number(),
      wealth: z.number(),
      authority: z.number(),
      resource: z.number(),
      peer: z.number(),
    }),
  }),
  palace: z.array(z.object({ name: z.string().min(1), allStars: z.array(z.object({ name: z.string(), type: z.string() })) })).length(12),
  sihua: z.object({
    huaLu: z.object({ star: z.string(), palace: z.string() }).nullable(),
    huaQuan: z.object({ star: z.string(), palace: z.string() }).nullable(),
    huaKe: z.object({ star: z.string(), palace: z.string() }).nullable(),
    huaJi: z.object({ star: z.string(), palace: z.string() }).nullable(),
  }),
  pattern: z.object({
    ruleVersion: z.string().min(1).optional(),
    confidence: z.enum(["low", "medium", "high"]),
    notes: z.array(z.string()),
  }),
  timingBase: z.object({
    referenceDate: z.string().date().optional(),
    yearBoundary: z.literal("lichun").optional(),
    luckCycleStart: z
      .object({
        method: z.literal("three-days-per-year-second-ratio-v1"),
        localDateTime: z.string().min(1),
        offset: z.object({
          years: z.number().int().nonnegative(),
          months: z.number().int().nonnegative(),
          days: z.number().int().nonnegative(),
          hours: z.number().int().nonnegative(),
          minutes: z.number().int().nonnegative(),
        }),
        ageConvention: z.literal("traditional_nominal_year"),
      })
      .optional(),
    luckCycles: z.array(
      z.object({
        startAge: z.number(),
        endAge: z.number(),
        tenGod: z.string(),
        elementRelation: z.string(),
      }),
    ),
    currentLuckCycle: z
      .object({
        startAge: z.number(),
        endAge: z.number(),
        pillar: z.string(),
        tenGod: z.string(),
        elementRelation: z.string(),
      })
      .nullable(),
    currentYear: z.object({ year: z.number(), pillar: z.string() }),
    annualFlows: z.array(z.object({ year: z.number(), pillar: z.string(), tenGod: z.string(), elementRelation: z.string() })),
  }),
  userFacingZh: z.object({
    summary: z.string().min(1),
    personality: z.string().min(1),
    disclaimer: z.string().min(1),
    calibration: z
      .object({
        birthPlace: z.string().nullable(),
        latitude: z.number().nullable(),
        longitude: z.number().nullable(),
        originalBirthTime: z.string().nullable(),
        birthUtcOffsetMinutes: z.number().int().nullable(),
        birthInstantUtc: z.string().datetime().nullable(),
        adjustedSolarDate: z.string().nullable().optional(),
        trueSolarTime: z.string().nullable(),
        trueSolarOffsetMinutes: z.number().int().nullable(),
        trueSolarMethod: z.enum([
          "apparent_solar_time_v3",
          "longitude_offset_v2",
          "longitude_offset_v1",
          "none",
        ]),
        notes: z.array(z.string()),
      })
      .optional(),
  }),
  engineVersion: z.string().min(1),
  generationSource: z.string().min(1),
});

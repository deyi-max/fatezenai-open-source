import type { NatalChartRow } from "@/lib/account/profile";
import type { NatalChart } from "@/lib/fortune/types";
import { IneligibleNatalChartError } from "@/lib/fortune/birth-input-reliability";

export function mapNatalChartRow(row: NatalChartRow): NatalChart {
  const bazi = row.bazi_json as NatalChart["bazi"];
  const ziwei = row.ziwei_json as NatalChart["ziwei"];
  const tenGods = row.ten_gods_json as NatalChart["tenGods"];
  const timingBase = row.timing_base_json as NatalChart["timingBase"];
  const palace = row.palace_json as NatalChart["palace"];
  if (ziwei.calculationStatus !== "exact") {
    throw new IneligibleNatalChartError(
      "旧命盘缺少明确的精确计算状态，必须重新生成，不能自动当作精确盘。",
    );
  }

  return {
    id: row.id,
    birthProfileId: row.birth_profile_id,
    bazi: {
      ...bazi,
      hiddenStems: bazi.hiddenStems ?? [],
      season: bazi.season ?? {
        monthBranch: bazi.pillars.month.branch,
        monthCommandElement: bazi.pillars.month.branchElement,
        seasonElement: bazi.pillars.month.branchElement,
        dayMasterSupport: "neutral",
      },
    },
    ziwei: {
      ...ziwei,
      calculationStatus: "exact",
      mingGongBranch:
        ziwei.mingGongBranch ??
        ziwei.palaces?.find((palace) => palace.isMingGong)?.earthlyBranch ??
        "",
      shenGongBranch:
        ziwei.shenGongBranch ??
        ziwei.palaces?.find((palace) => palace.isShenGong)?.earthlyBranch ??
        "",
      mingGongMainStars:
        ziwei.mingGongMainStars ??
        ziwei.palaces?.find((palace) => palace.isMingGong)?.mainStars ??
        [],
      shenGongMainStars:
        ziwei.shenGongMainStars ??
        ziwei.palaces?.find((palace) => palace.isShenGong)?.mainStars ??
        [],
      soulStar: ziwei.soulStar ?? null,
      bodyStar: ziwei.bodyStar ?? null,
      palaces: normalizePalaces(ziwei.palaces ?? []),
      palaceGroups: ziwei.palaceGroups ?? {
        mingTriad: [],
        shenTriad: [],
      },
    },
    fiveElements: row.five_elements_json as NatalChart["fiveElements"],
    tenGods: {
      ...tenGods,
      byHiddenStem: tenGods.byHiddenStem ?? [],
      structureSummary: tenGods.structureSummary ?? {
        output: 0,
        wealth: 0,
        authority: 0,
        resource: 0,
        peer: 0,
      },
    },
    palace: normalizePalaces(palace ?? []),
    sihua: row.sihua_json as NatalChart["sihua"],
    pattern: {
      ...(row.pattern_json as NatalChart["pattern"]),
      ruleVersion:
        (row.pattern_json as NatalChart["pattern"]).ruleVersion ??
        "legacy-unversioned",
    },
    timingBase: {
      ...timingBase,
      referenceDate: timingBase.referenceDate,
      yearBoundary: timingBase.yearBoundary ?? "lichun",
      currentLuckCycle: timingBase.currentLuckCycle ?? null,
      annualFlows: timingBase.annualFlows ?? [],
      luckCycles: (timingBase.luckCycles ?? []).map((cycle) => ({
        ...cycle,
        tenGod: cycle.tenGod ?? "待定",
        elementRelation: cycle.elementRelation ?? "待定",
      })),
    },
    userFacingZh: row.user_facing_zh_json as NatalChart["userFacingZh"],
    engineVersion: row.engine_version,
    generationSource: row.generation_source,
  };
}

function normalizePalaces(palaces: NatalChart["palace"]): NatalChart["palace"] {
  return palaces.map((palace) => ({
    ...palace,
    allStars: palace.allStars ?? [],
    oppositePalace: palace.oppositePalace ?? "",
    triadPalaces: palace.triadPalaces ?? [],
    lifeStage: palace.lifeStage ?? {
      changsheng12: null,
      boshi12: null,
      jiangqian12: null,
      suiqian12: null,
    },
    decadal: palace.decadal ?? {
      startAge: null,
      endAge: null,
      heavenlyStem: null,
      earthlyBranch: null,
    },
  }));
}

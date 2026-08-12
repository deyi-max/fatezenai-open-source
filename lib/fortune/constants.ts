import type { ElementKey, Polarity } from "@/lib/fortune/types";

export const ELEMENT_KEYS: ElementKey[] = ["wood", "fire", "earth", "metal", "water"];

export const ELEMENT_LABELS: Record<ElementKey, string> = {
  wood: "木",
  fire: "火",
  earth: "土",
  metal: "金",
  water: "水",
};

export const STEM_ELEMENTS = {
  甲: "wood",
  乙: "wood",
  丙: "fire",
  丁: "fire",
  戊: "earth",
  己: "earth",
  庚: "metal",
  辛: "metal",
  壬: "water",
  癸: "water",
} as const satisfies Record<string, ElementKey>;

export const STEM_POLARITY = {
  甲: "yang",
  乙: "yin",
  丙: "yang",
  丁: "yin",
  戊: "yang",
  己: "yin",
  庚: "yang",
  辛: "yin",
  壬: "yang",
  癸: "yin",
} as const satisfies Record<string, Polarity>;

export const BRANCH_ELEMENTS = {
  子: "water",
  丑: "earth",
  寅: "wood",
  卯: "wood",
  辰: "earth",
  巳: "fire",
  午: "fire",
  未: "earth",
  申: "metal",
  酉: "metal",
  戌: "earth",
  亥: "water",
} as const satisfies Record<string, ElementKey>;

export const BRANCH_MAIN_STEM = {
  子: "癸",
  丑: "己",
  寅: "甲",
  卯: "乙",
  辰: "戊",
  巳: "丙",
  午: "丁",
  未: "己",
  申: "庚",
  酉: "辛",
  戌: "戊",
  亥: "壬",
} as const satisfies Record<string, keyof typeof STEM_ELEMENTS>;

export const HIDDEN_STEMS = {
  子: ["癸"],
  丑: ["己", "癸", "辛"],
  寅: ["甲", "丙", "戊"],
  卯: ["乙"],
  辰: ["戊", "乙", "癸"],
  巳: ["丙", "戊", "庚"],
  午: ["丁", "己"],
  未: ["己", "丁", "乙"],
  申: ["庚", "壬", "戊"],
  酉: ["辛"],
  戌: ["戊", "辛", "丁"],
  亥: ["壬", "甲"],
} as const satisfies Record<string, string[]>;

export const GENERATES: Record<ElementKey, ElementKey> = {
  wood: "fire",
  fire: "earth",
  earth: "metal",
  metal: "water",
  water: "wood",
};

export const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: "earth",
  earth: "water",
  water: "fire",
  fire: "metal",
  metal: "wood",
};

export const TEN_GODS = [
  "比肩",
  "劫财",
  "食神",
  "伤官",
  "偏财",
  "正财",
  "七杀",
  "正官",
  "偏印",
  "正印",
] as const;

export const ZIWEI_MAJOR_STARS = [
  "紫微",
  "天机",
  "太阳",
  "武曲",
  "天同",
  "廉贞",
  "天府",
  "太阴",
  "贪狼",
  "巨门",
  "天相",
  "天梁",
  "七杀",
  "破军",
] as const;

export const MALEFIC_STARS = new Set(["擎羊", "陀罗", "火星", "铃星", "地空", "地劫", "天空", "大耗", "天刑", "天伤", "天使"]);
export const ASSISTANT_STARS = new Set([
  "文昌",
  "文曲",
  "左辅",
  "右弼",
  "天魁",
  "天钺",
  "禄存",
  "天马",
  "红鸾",
  "天喜",
  "龙池",
  "凤阁",
  "三台",
  "八座",
  "恩光",
  "天贵",
]);

import { astro } from "iztro";
import { ASSISTANT_STARS, MALEFIC_STARS } from "@/lib/fortune/constants";
import { calculateTrueSolarCalibration } from "@/lib/fortune/bazi";
import {
  assertExactBirthDetails,
  normalizeBirthGender,
} from "@/lib/fortune/birth-input-reliability";
import type { FortuneBirthInput, SihuaJson, ZiweiJson } from "@/lib/fortune/types";

astro.config({
  yearDivide: "normal",
  horoscopeDivide: "normal",
  ageDivide: "normal",
  dayDivide: "forward",
  algorithm: "zhongzhou",
});

export function generateZiweiBase(input: FortuneBirthInput): {
  ziwei: ZiweiJson;
  palace: ZiweiJson["palaces"];
  sihua: SihuaJson;
} {
  assertExactBirthDetails(input);
  const calibration = calculateTrueSolarCalibration({
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    birthTimeUnknown: input.birthTimeUnknown,
    birthUtcOffsetMinutes: input.birthUtcOffsetMinutes,
    longitude: input.longitude ?? null,
    timezone: input.timezone,
  });
  const [year, month, day] = (calibration.adjustedDate ?? input.birthDate).split("-").map(Number);
  const time = calibration.trueSolarTime ?? input.birthTime;
  if (!time) throw new RangeError("真太阳时校正后缺少可用于紫微排盘的时间。");
  const hour = Number(time.split(":")[0]);
  const solarDate = `${year}-${month}-${day}`;
  const timeIndex = hourToZiweiTimeIndex(hour);
  const gender = normalizeBirthGender(input.gender) === "female" ? "女" : "男";
  const astrolabe = astro.bySolar(solarDate, timeIndex, gender, true, "zh-CN");

  const palaceNames = astrolabe.palaces.map((palace) => String(palace.name));
  const palaces = astrolabe.palaces.map((palace, index) => {
    const majorStars = palace.majorStars.map((star) => String(star.name));
    const minorStars = palace.minorStars.map((star) => String(star.name));
    const adjectiveStars = palace.adjectiveStars.map((star) => String(star.name));
    const assistantStars = [...minorStars, ...adjectiveStars].filter((name) => ASSISTANT_STARS.has(name));
    const maleficStars = [...minorStars, ...adjectiveStars].filter((name) => MALEFIC_STARS.has(name));
    const allStars = [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars].map((star) => ({
      name: String(star.name),
      type: "type" in star ? String(star.type) : "unknown",
      brightness: "brightness" in star ? String(star.brightness ?? "") || undefined : undefined,
      mutagen: "mutagen" in star ? String(star.mutagen ?? "") || undefined : undefined,
      scope: "scope" in star ? String(star.scope ?? "") || undefined : undefined,
    }));
    const brightnessNotes = palace.majorStars
      .map((star) => {
        const brightness = "brightness" in star ? String(star.brightness ?? "") : "";
        return brightness ? `${String(star.name)}${brightness}` : "";
      })
      .filter(Boolean);
    const decadal = "decadal" in palace ? palace.decadal : null;

    return {
      name: String(palace.name),
      earthlyBranch: String(palace.earthlyBranch),
      heavenlyStem: String(palace.heavenlyStem),
      mainStars: majorStars,
      assistantStars,
      maleficStars,
      allStars,
      brightnessNotes,
      isMingGong: String(palace.earthlyBranch) === String(astrolabe.earthlyBranchOfSoulPalace),
      isShenGong: Boolean(palace.isBodyPalace),
      oppositePalace: palaceNames[(index + 6) % 12] ?? "",
      triadPalaces: [
        palaceNames[index],
        palaceNames[(index + 4) % 12],
        palaceNames[(index + 8) % 12],
      ].filter(Boolean),
      lifeStage: {
        changsheng12: "changsheng12" in palace ? String(palace.changsheng12 ?? "") || null : null,
        boshi12: "boshi12" in palace ? String(palace.boshi12 ?? "") || null : null,
        jiangqian12: "jiangqian12" in palace ? String(palace.jiangqian12 ?? "") || null : null,
        suiqian12: "suiqian12" in palace ? String(palace.suiqian12 ?? "") || null : null,
      },
      decadal: {
        startAge: decadal?.range?.[0] ?? null,
        endAge: decadal?.range?.[1] ?? null,
        heavenlyStem: decadal?.heavenlyStem ? String(decadal.heavenlyStem) : null,
        earthlyBranch: decadal?.earthlyBranch ? String(decadal.earthlyBranch) : null,
      },
    };
  });

  const mainStars = astrolabe.palaces.flatMap((palace) =>
    palace.majorStars.map((star) => ({
      name: String(star.name),
      palace: String(palace.name),
      brightness: "brightness" in star ? String(star.brightness ?? "") || undefined : undefined,
    })),
  );

  const sihua = buildSihua(astrolabe.palaces);

  const mingPalace = palaces.find((palace) => palace.isMingGong);
  const shenPalace = palaces.find((palace) => palace.isShenGong);
  const ziwei: ZiweiJson = {
    calculationStatus: "exact",
    mingGong: mingPalace?.name ?? "命宫",
    shenGong: shenPalace?.name ?? "身宫",
    mingGongBranch: mingPalace?.earthlyBranch ?? String(astrolabe.earthlyBranchOfSoulPalace),
    shenGongBranch: shenPalace?.earthlyBranch ?? String(astrolabe.earthlyBranchOfBodyPalace),
    mingGongMainStars: mingPalace?.mainStars ?? [],
    shenGongMainStars: shenPalace?.mainStars ?? [],
    soulStar: String(astrolabe.soul ?? "") || null,
    bodyStar: String(astrolabe.body ?? "") || null,
    wuxingJuName: String(astrolabe.fiveElementsClass),
    palaces,
    mainStars,
    palaceGroups: {
      mingTriad: palaces.find((palace) => palace.isMingGong)?.triadPalaces ?? [],
      shenTriad: palaces.find((palace) => palace.isShenGong)?.triadPalaces ?? [],
    },
  };

  return { ziwei, palace: palaces, sihua };
}

function hourToZiweiTimeIndex(hour: number) {
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

function buildSihua(palaces: ReturnType<typeof astro.bySolar>["palaces"]): SihuaJson {
  const result: SihuaJson = {
    huaLu: null,
    huaQuan: null,
    huaKe: null,
    huaJi: null,
  };

  for (const palace of palaces) {
    for (const star of [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]) {
      const mutagen = "mutagen" in star ? String(star.mutagen ?? "") : "";
      if (!mutagen) continue;
      const value = { star: String(star.name), palace: String(palace.name) };

      if (mutagen === "禄") result.huaLu = value;
      if (mutagen === "权") result.huaQuan = value;
      if (mutagen === "科") result.huaKe = value;
      if (mutagen === "忌") result.huaJi = value;
    }
  }

  return result;
}

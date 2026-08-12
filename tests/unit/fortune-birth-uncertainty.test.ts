import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBirthUncertaintyEnvelope,
  enumerateBirthInputCandidates,
} from "../../lib/fortune/birth-uncertainty";
import type { FortuneBirthInput } from "../../lib/fortune/types";

const completeBirth: FortuneBirthInput = {
  birthDate: "1990-06-15",
  birthTime: "10:30",
  birthTimeUnknown: false,
  birthPlace: "Shanghai",
  latitude: null,
  longitude: null,
  timezone: "Asia/Shanghai",
  gender: "female",
  focusArea: "self",
};

test("完整出生资料只生成一个 exact 候选", () => {
  const envelope = buildBirthUncertaintyEnvelope(
    completeBirth,
    new Date("2026-08-04T00:00:00.000Z"),
  );

  assert.equal(envelope.status, "exact");
  assert.equal(envelope.candidateCount, 1);
  assert.equal(envelope.candidateKeys.length, 1);
  assert.equal(envelope.canGenerateSingleCompleteChart, true);
  assert.deepEqual(envelope.omittedFields, []);
  assert.equal(envelope.candidates[0]?.birthTimeUnknown, false);
  assert.equal(envelope.candidates[0]?.birthTime, "10:30");
  assert.equal(envelope.candidates[0]?.gender, "female");
  assert.equal(envelope.candidates[0]?.birthUtcOffsetMinutes, 540);
  assert.equal(envelope.coverage.strategy, "exact_input");
  assert.equal(envelope.coverage.examinedLocalMinutes, 1);
  assert.ok(envelope.stable.yearPillar);
  assert.ok(envelope.stable.monthPillar);
  assert.ok(envelope.stable.dayPillar);
  assert.ok(envelope.stable.dayMaster);
});

test("公开候选枚举返回可直接计算的完整合法输入", () => {
  const candidates = enumerateBirthInputCandidates({
    ...completeBirth,
    birthDate: "2024-11-03",
    birthTime: "01:30",
    timezone: "America/New_York",
    gender: null,
  });

  assert.equal(candidates.length, 4);
  assert.deepEqual(
    [...new Set(candidates.map((candidate) => candidate.gender))],
    ["male", "female"],
  );
  assert.deepEqual(
    [...new Set(candidates.map((candidate) => candidate.birthUtcOffsetMinutes))],
    [-300, -240],
  );
  assert.ok(candidates.every((candidate) => candidate.birthTime === "01:30"));
  assert.ok(candidates.every((candidate) => candidate.birthTimeUnknown === false));
  assert.ok(candidates.every((candidate) => Number.isInteger(candidate.birthUtcOffsetMinutes)));
});

test("出生时间未知时扫描全部 1440 分钟并覆盖全部紫微时辰", () => {
  const envelope = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    birthTime: null,
    birthTimeUnknown: true,
  });

  assert.equal(envelope.status, "range");
  assert.equal(envelope.candidateCount, 13);
  assert.equal(
    envelope.coverage.strategy,
    "all_local_minutes_structural_deduplication",
  );
  assert.equal(envelope.coverage.examinedLocalMinutes, 1440);
  assert.equal(envelope.coverage.rawResolvedInputCount, 1440);
  assert.equal(envelope.coverage.distinctStructuralCandidateCount, 13);
  assert.ok(envelope.candidateSets.birthTimes.length > 1);
  assert.deepEqual(envelope.candidateSets.ziweiTimeIndexes, [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  ]);
  assert.ok(envelope.ziweiCandidateSets.mingGongBranches.length > 1);
  assert.deepEqual(envelope.omittedFields, ["birthTime"]);
  assert.equal(envelope.canGenerateSingleCompleteChart, false);
  assert.ok(envelope.candidates.every((candidate) => !candidate.birthTimeUnknown));
});

test("性别缺失时完整枚举 male 和 female", () => {
  const envelope = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    gender: null,
  });

  assert.equal(envelope.candidateCount, 2);
  assert.deepEqual(envelope.candidateSets.genders, ["male", "female"]);
  assert.deepEqual(envelope.omittedFields, ["gender"]);
  assert.ok(envelope.candidates.every((candidate) => candidate.gender !== null));
});

test("出生时间与性别都未知时不输出单一紫微结论", () => {
  const envelope = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    birthTime: null,
    birthTimeUnknown: true,
    gender: null,
  });

  assert.equal(envelope.candidateCount, 26);
  assert.equal(envelope.coverage.examinedLocalMinutes, 1440);
  assert.equal(envelope.coverage.rawResolvedInputCount, 2880);
  assert.deepEqual(envelope.omittedFields, ["birthTime", "gender"]);
  assert.equal(envelope.canGenerateSingleCompleteChart, false);
  assert.ok(envelope.ziweiCandidateSets.mingGongBranches.length > 1);
  assert.ok(envelope.ziweiCandidateSets.shenGongBranches.length > 1);
  assert.ok(envelope.ziweiCandidateSets.wuxingJuNames.length > 1);
});

test("稳定字段仅在所有候选结果一致时出现", () => {
  const fixedTime = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    gender: null,
  });
  assert.equal(fixedTime.candidateSets.dayPillars.length, 1);
  assert.equal(fixedTime.stable.dayPillar, fixedTime.candidateSets.dayPillars[0]);

  const crossingDates = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    birthDate: "1990-06-15",
    birthTime: null,
    birthTimeUnknown: true,
    longitude: 179,
    timezone: "UTC",
  });
  assert.ok(crossingDates.candidateSets.dayPillars.length > 1);
  assert.equal(crossingDates.stable.dayPillar, undefined);
  assert.equal(crossingDates.stable.dayMaster, undefined);
});

test("重复的当地时间展开全部合法 UTC offset", () => {
  const envelope = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    birthDate: "2024-11-03",
    birthTime: "01:30",
    timezone: "America/New_York",
  });

  assert.equal(envelope.status, "range");
  assert.equal(envelope.candidateCount, 2);
  assert.deepEqual(envelope.candidateSets.birthUtcOffsetMinutes, [-300, -240]);
  assert.equal(new Set(envelope.candidateKeys).size, 2);
  assert.equal(envelope.canGenerateSingleCompleteChart, false);
});

test("整天不存在的当地日期不会生成伪候选", () => {
  const envelope = buildBirthUncertaintyEnvelope({
    ...completeBirth,
    birthDate: "2011-12-30",
    birthTime: null,
    birthTimeUnknown: true,
    timezone: "Pacific/Apia",
  });

  assert.equal(envelope.status, "unresolvable");
  assert.equal(envelope.candidateCount, 0);
  assert.deepEqual(envelope.candidates, []);
  assert.deepEqual(envelope.stable, {});
  assert.equal(envelope.canGenerateSingleCompleteChart, false);
  assert.equal(envelope.coverage.examinedLocalMinutes, 1440);
  assert.equal(envelope.coverage.rawResolvedInputCount, 0);
});

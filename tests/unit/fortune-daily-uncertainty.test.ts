import assert from "node:assert/strict";
import test from "node:test";
import { enumerateBirthInputCandidates } from "../../lib/fortune/birth-uncertainty";
import { buildDailyUncertaintyEnvelope } from "../../lib/readings/daily-uncertainty";
import type { FortuneBirthInput } from "../../lib/fortune/types";

const completeBirth: FortuneBirthInput = {
  birthDate: "1990-06-15",
  birthTime: "10:30",
  birthTimeUnknown: false,
  birthPlace: "哈尔滨",
  latitude: 45.75,
  longitude: 126.63,
  timezone: "Asia/Shanghai",
  gender: "female",
  focusArea: "career",
};

test("完整资料只生成一个 exact Today", () => {
  const envelope = buildDailyUncertaintyEnvelope({
    birth: completeBirth,
    localDateTime: "2026-08-04 12:00:00",
    timeZone: "Asia/Shanghai",
  });

  assert.equal(envelope.status, "exact");
  assert.equal(envelope.candidateCount, 1);
  assert.equal(envelope.canIssueSinglePersonalizedToday, true);
  assert.equal(envelope.postures.length, 1);
  assert.deepEqual(envelope.omittedFactors, []);
});

test("未知时间必须比较全部候选，不能把正午结果当成唯一 Today", () => {
  const envelope = buildDailyUncertaintyEnvelope({
    birth: { ...completeBirth, birthTime: null, birthTimeUnknown: true },
    localDateTime: "2026-08-04 12:00:00",
    timeZone: "Asia/Shanghai",
  });

  assert.equal(envelope.candidateCount, 14);
  assert.notEqual(envelope.status, "exact");
  assert.equal(envelope.canIssueSinglePersonalizedToday, false);
  assert.ok(envelope.omittedFactors.includes("hour_pillar"));
  assert.ok(envelope.scoreRange);
  assert.ok(envelope.scoreRange.min <= envelope.scoreRange.max);
  if (envelope.status === "divergent") {
    assert.equal(envelope.consensus, null);
  }
});

test("未知时间和性别必须比较全部结构候选且不输出单点分数", () => {
  const envelope = buildDailyUncertaintyEnvelope({
    birth: {
      ...completeBirth,
      birthTime: null,
      birthTimeUnknown: true,
      gender: null,
    },
    localDateTime: "2026-08-04 12:00:00",
    timeZone: "Asia/Shanghai",
  });

  assert.equal(envelope.candidateCount, 28);
  assert.notEqual(envelope.status, "exact");
  assert.equal(envelope.canIssueSinglePersonalizedToday, false);
  assert.ok(envelope.omittedFactors.includes("single_luck_cycle_direction"));
  assert.ok(envelope.scoreRange);
  assert.notEqual(typeof envelope.scoreRange, "number");
});

test("未知出生时刻在精确大运边界不能合并 Today 候选", () => {
  const birth: FortuneBirthInput = {
    birthDate: "2020-08-17",
    birthTime: null,
    birthTimeUnknown: true,
    birthPlace: "中国",
    latitude: null,
    longitude: null,
    timezone: "Asia/Shanghai",
    gender: "female",
    focusArea: "career",
  };

  const structuralCandidates = enumerateBirthInputCandidates(birth);
  const dailyEnvelope = buildDailyUncertaintyEnvelope({
    birth,
    localDateTime: "2023-12-31 23:38:00",
    timeZone: "Asia/Shanghai",
  });

  assert.equal(structuralCandidates.length, 13);
  assert.equal(dailyEnvelope.candidateCount, 14);
  assert.notEqual(dailyEnvelope.status, "exact");
  assert.equal(dailyEnvelope.canIssueSinglePersonalizedToday, false);
});

test("Today 候选在夏令时重复时刻必须使用真实 UTC 瞬间", () => {
  const envelope = buildDailyUncertaintyEnvelope({
    birth: completeBirth,
    localDateTime: "2024-11-03 01:30:00",
    timeZone: "America/New_York",
    instantUtc: "2024-11-03T05:30:00.000Z",
  });

  assert.equal(envelope.status, "exact");
  assert.equal(envelope.candidateCount, 1);
  assert.equal(envelope.canIssueSinglePersonalizedToday, true);
});

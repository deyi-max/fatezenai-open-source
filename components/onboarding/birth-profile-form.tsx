"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Surface } from "@/components/ui/surface";
import { TimingWindowMark } from "@/components/ui/timing-window-mark";
import { BirthPlacePicker } from "@/components/onboarding/birth-place-picker";
import { getBrowserTimeZoneFallback } from "@/lib/geo/time-zones";
import { assessLocalDateTime } from "@/lib/fortune/local-date-time";
import type { BirthPlaceCandidate } from "@/lib/geo/types";
import { birthProfileSchema, type BirthProfileInput } from "@/lib/validation/birth-profile";

type FormErrors = Partial<Record<keyof BirthProfileInput, string>>;

const hourOptions = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const minuteOptions = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, "0"));

function applyBirthPlaceCandidate(input: BirthProfileInput, candidate: BirthPlaceCandidate): BirthProfileInput {
  return {
    ...input,
    birthPlace: candidate.city ?? candidate.label,
    birthPlaceFormatted: candidate.label,
    birthPlaceCountry: candidate.country ?? undefined,
    birthPlaceCountryCode: candidate.countryCode ?? undefined,
    birthPlaceRegion: candidate.region ?? undefined,
    birthPlaceCity: candidate.city ?? undefined,
    birthPlaceResultType: candidate.resultType ?? undefined,
    birthPlaceProvider: candidate.provider,
    birthPlaceProviderId: candidate.providerId ?? undefined,
    birthPlaceConfidence: candidate.confidence ?? undefined,
    latitude: candidate.latitude,
    longitude: candidate.longitude,
    timezone: candidate.timezone ?? "",
    birthUtcOffsetMinutes: undefined,
  };
}

export function BirthProfileForm() {
  const router = useRouter();
  const defaultTimezone = useMemo(() => {
    return getBrowserTimeZoneFallback();
  }, []);

  const [form, setForm] = useState<BirthProfileInput>({
    birthDate: "",
    birthTime: "",
    birthTimeUnknown: false,
    birthPlace: "",
    timezone: defaultTimezone,
    gender: undefined,
    focusArea: "career",
    birthPlaceProvider: "catalog",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function update<K extends keyof BirthProfileInput>(key: K, value: BirthProfileInput[K]) {
    const resetsUtcOffset =
      key === "birthDate" ||
      key === "birthTime" ||
      key === "birthTimeUnknown" ||
      key === "timezone";
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(resetsUtcOffset ? { birthUtcOffsetMinutes: undefined } : {}),
    }));
    setErrors((current) => ({
      ...current,
      [key]: undefined,
      ...(resetsUtcOffset ? { birthUtcOffsetMinutes: undefined } : {}),
    }));
  }

  const localTimeAssessment = useMemo(() => {
    if (
      form.birthTimeUnknown ||
      !form.birthDate ||
      !form.birthTime ||
      !form.timezone
    ) {
      return null;
    }
    return assessLocalDateTime({
      date: form.birthDate,
      time: form.birthTime,
      timezone: form.timezone,
    });
  }, [form.birthDate, form.birthTime, form.birthTimeUnknown, form.timezone]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setBusy(true);

    const parsed = birthProfileSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof BirthProfileInput | undefined;
        if (key) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setBusy(false);
      return;
    }

    const response = await fetch("/api/account/birth-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        birthProfile: parsed.data,
        accountTimezone: defaultTimezone,
      }),
    });

    if (response.ok) {
      const chartResponse = await fetch("/api/charts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: false }),
      });

      setBusy(false);
      if (!chartResponse.ok) {
        const chartPayload = (await chartResponse.json()) as {
          error?: { code?: string; message?: string };
        };
        if (chartPayload.error?.code === "BIRTH_DETAILS_REQUIRED") {
          setStatus(chartPayload.error.message ?? "请补充准确出生时间和排盘性别后再生成完整命盘。");
          return;
        }
        setStatus("出生信息已保存，但基础命盘生成失败。请稍后在基础命盘页重试。");
        router.push("/chart?generate=1");
        return;
      }

      router.push("/daily");
      return;
    }

    if (response.status === 401) {
      setBusy(false);
      setStatus("请先登录后再建立命理档案。");
      router.push("/login");
      return;
    }

    {
      const payload = (await response.json()) as { error?: { message?: string } };
      setStatus(payload.error?.message ?? "命理档案保存失败");
      setBusy(false);
      return;
    }
  }

  function selectBirthPlace(candidate: BirthPlaceCandidate) {
    setForm((current) => applyBirthPlaceCandidate(current, candidate));
    setErrors((current) => ({
      ...current,
      birthPlace: undefined,
      timezone: undefined,
      birthUtcOffsetMinutes: undefined,
    }));
  }

  function clearBirthPlace() {
    setForm((current) => ({
      ...current,
      birthPlace: "",
      birthPlaceFormatted: undefined,
      birthPlaceCountry: undefined,
      birthPlaceCountryCode: undefined,
      birthPlaceRegion: undefined,
      birthPlaceCity: undefined,
      birthPlaceResultType: undefined,
      birthPlaceProviderId: undefined,
      birthPlaceConfidence: undefined,
      latitude: undefined,
      longitude: undefined,
      timezone: defaultTimezone,
      birthUtcOffsetMinutes: undefined,
    }));
    setErrors((current) => ({ ...current, birthPlace: undefined }));
  }

  return (
    <Surface className="relative overflow-hidden p-0" elevation="overlay" tone="base">
      <div className="pointer-events-none absolute -right-16 -top-20 hidden opacity-35 lg:block">
        <TimingWindowMark sizeClassName="h-48 w-56" />
      </div>
      <form className="relative z-10 grid gap-0" onSubmit={submit}>
        <div className="grid gap-2 border-b border-[var(--ds-color-border-default)] p-5 md:p-7">
          <p className="text-sm font-semibold text-[var(--ds-color-action-default)]">1/2 填写出生信息</p>
          <h1 className="text-2xl font-bold md:text-3xl">先建立你的基础命理档案</h1>
          <p className="text-sm leading-7 text-[var(--ds-color-text-muted)]">
            这些信息只用于生成每日解读。第一版不会公开展示你的出生日期、时间和地点。
          </p>
        </div>

        <div className="grid gap-6 p-5 md:p-7">
          <FormStep
            index="01"
            title="出生时间"
            description="用于确定四柱时辰和紫微时辰。不确定时可以保存，但系统不会用正午替代并生成假精确命盘。"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="出生日期"
                type="date"
                value={form.birthDate}
                description={errors.birthDate}
                invalid={Boolean(errors.birthDate)}
                onChange={(event) => update("birthDate", event.target.value)}
              />
              <BirthTimeSelect
                key={form.birthTimeUnknown ? "birth-time-unknown" : "birth-time-known"}
                value={form.birthTime}
                error={errors.birthTime}
                disabled={form.birthTimeUnknown}
                onChange={(value) => update("birthTime", value)}
              />
            </div>

            <label className="flex items-start gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] p-4 text-sm leading-6 text-[var(--ds-color-text-muted)]">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-[var(--ds-color-action-default)]"
                checked={form.birthTimeUnknown}
                onChange={(event) => {
                  update("birthTimeUnknown", event.target.checked);
                  if (event.target.checked) update("birthTime", "");
                }}
              />
              <span>
                我不确定出生时间
                <span className="block text-xs leading-5">
                  系统会保留未知状态；完整命盘与 Today 需要补充准确时间。
                </span>
              </span>
            </label>

            {localTimeAssessment?.status === "ambiguous" ? (
              <fieldset className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-status-warning)] bg-[var(--ds-color-surface-default)] p-4">
                <legend className="px-1 text-sm font-semibold text-[var(--ds-color-text-primary)]">
                  这个当地时间出现过两次
                </legend>
                <p className="text-xs leading-5 text-[var(--ds-color-text-muted)]">
                  当天夏令时结束，时钟回拨后再次走到同一时间。请按出生记录选择第一次或第二次。
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[...localTimeAssessment.possibleOffsetsMinutes]
                    .sort((left, right) => right - left)
                    .map((offset, index) => (
                      <label
                        key={offset}
                        className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] px-4 py-3 text-sm font-medium text-[var(--ds-color-text-primary)]"
                      >
                        <input
                          type="radio"
                          name="birthUtcOffsetMinutes"
                          className="size-4 accent-[var(--ds-color-action-default)]"
                          checked={form.birthUtcOffsetMinutes === offset}
                          onChange={() => update("birthUtcOffsetMinutes", offset)}
                        />
                        <span>
                          {index === 0 ? "第一次" : "第二次"} · {formatUtcOffset(offset)}
                        </span>
                      </label>
                    ))}
                </div>
                {errors.birthUtcOffsetMinutes ? (
                  <p className="text-sm text-[var(--ds-color-status-destructive)]">
                    {errors.birthUtcOffsetMinutes}
                  </p>
                ) : null}
              </fieldset>
            ) : null}
          </FormStep>

          <FormStep
            index="02"
            title="出生地"
            description="选择国家、省州和城市后，系统会保存经纬度和出生地时区，用于经度校正。"
          >
            <BirthPlacePicker
              selectedLabel={form.birthPlaceFormatted}
              latitude={form.latitude}
              longitude={form.longitude}
              timezone={form.timezone}
              error={errors.birthPlace}
              onClear={clearBirthPlace}
              onSelect={selectBirthPlace}
            />
          </FormStep>

          <FormStep
            index="03"
            title="排盘性别"
            description="紫微和大运方向会使用这项资料。系统不会在缺失时默认按男性排盘。"
          >
            <label className="grid gap-2 text-sm font-semibold text-[var(--ds-color-text-primary)]">
              <span>排盘性别</span>
              <select
                aria-label="排盘性别"
                value={form.gender ?? ""}
                onChange={(event) => update("gender", event.target.value as BirthProfileInput["gender"])}
                className="min-h-12 rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition focus-visible:border-[var(--ds-color-action-default)]"
              >
                <option value="">暂不填写</option>
                <option value="male">男</option>
                <option value="female">女</option>
              </select>
              <span className="text-xs font-normal leading-5 text-[var(--ds-color-text-muted)]">
                暂不填写也可以保存资料，但不会生成单一紫微盘、大运或 Today。
              </span>
              {errors.gender ? (
                <span className="text-xs font-normal leading-5 text-[var(--ds-color-status-destructive)]">
                  {errors.gender}
                </span>
              ) : null}
            </label>
          </FormStep>

          <div className="grid gap-3 rounded-[var(--ds-radius-lg)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-action-subtle)] p-4">
            <p className="text-sm font-bold text-[var(--ds-color-text-primary)]">生成后会保存什么</p>
            <div className="grid gap-2 text-xs leading-5 text-[var(--ds-color-text-muted)] sm:grid-cols-3">
              <p>出生日期、时间和不确定状态</p>
              <p>城市、国家、经纬度和出生地时区</p>
              <p>基础命盘、真太阳时校正和每日解读入口</p>
            </div>
          </div>

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "正在生成..." : "生成基础命盘"}
          </Button>
          {status ? <p className="text-sm leading-6 text-[var(--ds-color-status-destructive)]">{status}</p> : null}
        </div>
      </form>
    </Surface>
  );
}

function formatUtcOffset(offsetMinutes: number) {
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absolute = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
  const minutes = String(absolute % 60).padStart(2, "0");
  return `UTC${sign}${hours}:${minutes}`;
}

function FormStep({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4">
      <div className="grid gap-2 sm:grid-cols-[64px_1fr]">
        <p className="fz-display-number text-3xl leading-none text-[var(--ds-color-action-default)]">{index}</p>
        <div>
          <h2 className="text-xl font-bold text-[var(--ds-color-text-primary)]">{title}</h2>
          <p className="mt-1 text-sm leading-7 text-[var(--ds-color-text-muted)]">{description}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:pl-16">{children}</div>
    </section>
  );
}

function BirthTimeSelect({
  value,
  error,
  disabled,
  onChange,
}: {
  value?: string;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const [initialHour = "", initialMinute = ""] = value?.split(":") ?? [];
  const [draftHour, setDraftHour] = useState(initialHour);
  const [draftMinute, setDraftMinute] = useState(initialMinute);

  function updatePart(nextHour: string, nextMinute: string) {
    setDraftHour(nextHour);
    setDraftMinute(nextMinute);

    if (!nextHour || !nextMinute) {
      onChange("");
      return;
    }

    onChange(`${nextHour}:${nextMinute}`);
  }

  return (
    <div className="grid gap-2 text-sm font-semibold text-[var(--ds-color-text-primary)]">
      <span>出生时间</span>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <select
          aria-label="出生小时"
          value={draftHour}
          disabled={disabled}
          onChange={(event) => updatePart(event.target.value, draftMinute)}
          className="min-h-12 rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition disabled:opacity-50 focus-visible:border-[var(--ds-color-action-default)]"
        >
          <option value="">小时</option>
          {hourOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <span className="text-[var(--ds-color-text-muted)]">:</span>
        <select
          aria-label="出生分钟"
          value={draftMinute}
          disabled={disabled}
          onChange={(event) => updatePart(draftHour, event.target.value)}
          className="min-h-12 rounded-[var(--ds-radius-md)] border border-[var(--ds-color-border-default)] bg-[var(--ds-color-surface-default)] px-4 py-2 text-base text-[var(--ds-color-text-primary)] outline-none transition disabled:opacity-50 focus-visible:border-[var(--ds-color-action-default)]"
        >
          <option value="">分钟</option>
          {minuteOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs leading-5 text-[var(--ds-color-text-muted)]">
        不确定时可勾选下方选项，系统会降低时辰相关判断权重。
      </p>
      {error ? <p className="text-sm text-[var(--ds-color-status-destructive)]">{error}</p> : null}
    </div>
  );
}

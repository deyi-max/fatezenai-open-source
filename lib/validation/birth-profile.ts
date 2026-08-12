import { z } from "zod";
import {
  LocalDateTimeResolutionError,
  resolveLocalDateTime,
} from "@/lib/fortune/local-date-time";

export const birthProfileSchema = z
  .object({
    birthDate: z.string().min(1, "请选择出生日期"),
    birthTime: z.string().optional(),
    birthTimeUnknown: z.boolean(),
    birthUtcOffsetMinutes: z.number().int().min(-840).max(840).optional(),
    birthPlace: z.string().min(1, "请填写出生地"),
    timezone: z.string().min(1, "请选择时区"),
    gender: z.preprocess(
      (value) => (value === "" || value == null ? undefined : value),
      z.enum(["male", "female"], {
        message: "排盘性别只能选择男或女",
      }).optional(),
    ),
    focusArea: z.enum(["career", "love", "wealth", "self"]).default("career"),
    birthPlaceFormatted: z.string().optional(),
    birthPlaceCountry: z.string().optional(),
    birthPlaceCountryCode: z.string().optional(),
    birthPlaceRegion: z.string().optional(),
    birthPlaceCity: z.string().optional(),
    birthPlaceResultType: z.string().optional(),
    birthPlaceProvider: z.enum(["manual", "catalog", "geoapify"]).default("manual"),
    birthPlaceProviderId: z.string().optional(),
    birthPlaceConfidence: z.number().min(0).max(1).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .refine((data) => data.birthTimeUnknown || Boolean(data.birthTime), {
    message: "请填写出生时间，或选择不确定",
    path: ["birthTime"],
  })
  .refine((data) => data.birthPlaceProvider === "manual" || (typeof data.latitude === "number" && typeof data.longitude === "number"), {
    message: "请依次选择国家/地区、省/州和城市/地点。",
    path: ["birthPlace"],
  })
  .refine((data) => new Date(data.birthDate).getTime() <= Date.now(), {
    message: "出生日期不能晚于今天",
    path: ["birthDate"],
  })
  .superRefine((data, context) => {
    if (data.birthTimeUnknown && data.birthUtcOffsetMinutes != null) {
      context.addIssue({
        code: "custom",
        message: "出生时间不确定时不能选择 UTC 偏移。",
        path: ["birthUtcOffsetMinutes"],
      });
      return;
    }
    if (
      data.birthTimeUnknown ||
      !data.birthTime ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data.birthDate)
    ) {
      return;
    }
    try {
      resolveLocalDateTime({
        date: data.birthDate,
        time: data.birthTime,
        timezone: data.timezone,
        selectedOffsetMinutes: data.birthUtcOffsetMinutes,
      });
    } catch (error) {
      if (!(error instanceof LocalDateTimeResolutionError)) throw error;
      const path =
        error.code === "INVALID_TIMEZONE"
          ? ["timezone"]
          : error.code === "AMBIGUOUS_LOCAL_TIME" ||
              error.code === "OFFSET_MISMATCH"
            ? ["birthUtcOffsetMinutes"]
            : ["birthTime"];
      context.addIssue({
        code: "custom",
        message: error.message,
        path,
      });
    }
  });

export type BirthProfileInput = z.infer<typeof birthProfileSchema>;

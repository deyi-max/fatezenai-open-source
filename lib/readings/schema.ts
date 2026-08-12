import { z } from "zod";

export const userFacingZhReadingSchema = z.object({
  title: z.string(),
  dateLabel: z.string(),
  theme: z.string(),
  summary: z.string(),
  basis: z.array(z.object({ label: z.string(), content: z.string() })),
  sections: z.record(z.string(), z.object({ title: z.string(), content: z.string() })),
  do: z.array(z.string()),
  avoid: z.array(z.string()),
  focusWord: z.string(),
  luckyColor: z.string(),
  shareLine: z.string(),
});

export const dailyReadingSchema = z.object({
  id: z.string().optional(),
  readingDate: z.string().min(1),
  rawCnReading: z.string().min(1),
  logicSummary: z.record(z.string(), z.unknown()),
  userFacingZh: userFacingZhReadingSchema,
  generationSource: z.string().min(1),
});

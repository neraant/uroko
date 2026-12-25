import { z } from "zod";
import { lessonFormatSchema } from "#src/lesson/lesson.schema";
import { currencySchema } from "#src/shared/currency.schema";
import { textSchema } from "#src/shared/text.schema";

const MAX_OCCURRENCES = 200;

export const RepeatEnd = { Never: "never", Date: "date", Count: "count" } as const;

const repeatEndSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal(RepeatEnd.Never) }),
  z.object({ kind: z.literal(RepeatEnd.Date), date: z.iso.date() }),
  z.object({ kind: z.literal(RepeatEnd.Count), count: z.int().min(1).max(MAX_OCCURRENCES) }),
]);

const isTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

const templateSchema = z.object({
  durationMinutes: z.int().min(5).max(720),
  format: lessonFormatSchema,
  meetUrl: z.url({ protocol: /^https$/ }).nullable(),
  price: z.object({ price: z.int().min(0), currency: currencySchema }),
  topic: textSchema.max(200).nullable(),
});

export const createSeriesInputSchema = templateSchema.extend({
  audience: z.union([z.object({ studentId: z.uuid() }).strict(), z.object({ groupId: z.uuid() }).strict()]),
  isoWeekdays: z.array(z.int().min(1).max(7)).min(1).max(7),
  intervalWeeks: z.union([z.literal(1), z.literal(2)]),
  startDate: z.iso.date(),
  startTime: z.iso.time({ precision: -1 }),
  timeZone: z.string().refine(isTimeZone),
  end: repeatEndSchema,
});
export type CreateSeriesInputType = z.infer<typeof createSeriesInputSchema>;

export const ChangeScope = { Lesson: "lesson", Following: "following", Series: "series" } as const;

export const changeLessonInputSchema = z.object({
  id: z.uuid(),
  scope: z.enum(ChangeScope),
  changes: templateSchema.partial(),
});
export type ChangeLessonInputType = z.infer<typeof changeLessonInputSchema>;

import { z } from "zod";
import {
  durationMinutesSchema,
  lessonFormatSchema,
  lessonPriceSchema,
  lessonReasonSchema,
  meetUrlSchema,
  startsAtSchema,
} from "#src/lesson/lesson.schema";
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

const moneySchema = z.object({ price: lessonPriceSchema, currency: currencySchema });

const templateSchema = z.object({
  durationMinutes: durationMinutesSchema,
  format: lessonFormatSchema,
  meetUrl: meetUrlSchema.nullable(),
  price: moneySchema,
  topic: textSchema.max(200).nullable(),
});

export const createSeriesInputSchema = templateSchema.omit({ price: true }).extend({
  audience: z.union([z.object({ studentId: z.uuid() }).strict(), z.object({ groupId: z.uuid() }).strict()]),
  isoWeekdays: z.array(z.int().min(1).max(7)).min(1).max(7),
  intervalWeeks: z.union([z.literal(1), z.literal(2)]),
  startDate: z.iso.date(),
  startTime: z.iso.time({ precision: -1 }),
  timeZone: z.string().refine(isTimeZone),
  end: repeatEndSchema,
  price: lessonPriceSchema,
});
export type CreateSeriesInputType = z.infer<typeof createSeriesInputSchema>;

export const ChangeScope = { Lesson: "lesson", Following: "following", Series: "series" } as const;

export const changeLessonInputSchema = z.object({
  id: z.uuid(),
  scope: z.enum(ChangeScope),
  changes: templateSchema.partial(),
  rescheduleReason: lessonReasonSchema.optional(),
});
export type ChangeLessonInputType = z.infer<typeof changeLessonInputSchema>;

export const moveLessonInputSchema = z.object({
  id: z.uuid(),
  scope: z.enum(ChangeScope).default(ChangeScope.Lesson),
  startsAt: startsAtSchema,
  durationMinutes: durationMinutesSchema,
  reason: lessonReasonSchema.optional(),
});
export type MoveLessonInputType = z.infer<typeof moveLessonInputSchema>;

export const cancelLessonInputSchema = z
  .object({
    id: z.uuid(),
    scope: z.enum(ChangeScope),
    reason: lessonReasonSchema.optional(),
    isCharged: z.boolean().default(false),
  })
  .refine(({ scope, isCharged }) => !isCharged || scope === ChangeScope.Lesson, { path: ["isCharged"] });
export type CancelLessonInputType = z.infer<typeof cancelLessonInputSchema>;

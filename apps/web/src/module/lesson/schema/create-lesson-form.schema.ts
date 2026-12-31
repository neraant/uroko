import { RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { durationMinutesSchema, lessonFormatSchema, lessonPriceSchema } from "@workspace/contract/lesson/lesson.schema";
import { z } from "zod";
import { checkMeetUrl } from "@/module/lesson/schema/meet-url.schema";

const nullableText = z.string().nullable();
const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export const createLessonFormSchema = z
  .object({
    audience: nullableText.pipe(z.string()),
    date: nullableText.pipe(z.iso.date()),
    time: nullableText.pipe(z.iso.time({ precision: -1 })),
    durationMinutes: durationMinutesSchema,
    price: z.union([z.number(), z.nan(), z.null()]).pipe(lessonPriceSchema),
    format: lessonFormatSchema,
    meetUrl: z.string(),
    repeat: z.boolean(),
    isoWeekdays: z.array(z.int().min(1).max(7)),
    intervalWeeks: z.enum(["1", "2"]),
    endKind: z.enum(RepeatEnd),
    endDate: nullableText,
    endCount: z.union([z.coerce.number<number | string>(), z.nan(), z.null()]),
  })
  .superRefine(checkMeetUrl)
  .superRefine((value, context) => {
    if (!value.repeat) return;
    if (value.isoWeekdays.length === 0) {
      context.addIssue({ code: "custom", path: ["isoWeekdays"] });
    }
    if (
      value.endKind === RepeatEnd.Date &&
      (value.endDate === null || !z.iso.date().safeParse(value.endDate).success)
    ) {
      context.addIssue({ code: "custom", path: ["endDate"] });
    }
    if (value.endKind === RepeatEnd.Count) {
      const count = z.coerce.number<number | string>().int().min(1).max(200).safeParse(value.endCount);
      if (!count.success) {
        context.addIssue({ code: "custom", path: ["endCount"] });
      }
    }
  });
export type CreateLessonFormType = z.input<typeof createLessonFormSchema>;
export { ISO_WEEKDAYS };

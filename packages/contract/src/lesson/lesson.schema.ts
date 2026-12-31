import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";
import { createPageSchema, paginationInputSchema } from "#src/shared/pagination.schema";
import { textSchema } from "#src/shared/text.schema";

export const MAX_CALL_STUDENTS = 9;

export const LessonFormat = { Uroko: "uroko", Meet: "meet", InPerson: "in_person" } as const;
export const lessonFormatSchema = z.enum(LessonFormat);
export type LessonFormatType = z.infer<typeof lessonFormatSchema>;

export const LessonStatus = { Scheduled: "scheduled", Completed: "completed", Cancelled: "cancelled" } as const;
export const lessonStatusSchema = z.enum(LessonStatus);
export type LessonStatusType = z.infer<typeof lessonStatusSchema>;

export const LessonAccess = {
  Full: "full",
  /** An archived student: opens everything and changes nothing. */
  ReadOnly: "readOnly",
  /** Removed from the group: sees the lesson in the history, but not its call, boards, files and recordings. */
  History: "history",
} as const;
export type LessonAccessType = (typeof LessonAccess)[keyof typeof LessonAccess];

export const durationMinutesSchema = z.coerce.number<number | string>().int().min(5).max(720);
export const lessonPriceSchema = z.int().min(0).max(1_000_000_000);

export const MEET_URL_FORMAT = "meet_url";
export const meetUrlSchema = z
  .string()
  .trim()
  .pipe(z.stringFormat(MEET_URL_FORMAT, /^https:\/\/meet\.google\.com\/[^\s/]\S{0,499}$/));

export const lessonReasonSchema = textSchema.max(500);

export const startsAtSchema = z.coerce
  .date<Date | string>()
  .min(new Date("2000-01-01T00:00:00Z"))
  .max(new Date("2100-01-01T00:00:00Z"));

export const findOverlapsInputSchema = z.object({
  startsAt: startsAtSchema,
  durationMinutes: durationMinutesSchema,
});
export type FindOverlapsInputType = z.infer<typeof findOverlapsInputSchema>;

export const overlapDtoSchema = z.object({
  kind: z.enum(["lesson", "busy"]),
  id: z.uuid(),
  title: z.string().nullable(),
  startsAt: z.date(),
  endsAt: z.date(),
});
export type OverlapDtoType = z.infer<typeof overlapDtoSchema>;

export const createLessonInputSchema = z
  .object({
    studentId: z.uuid().nullable(),
    groupId: z.uuid().nullable(),
    startsAt: startsAtSchema,
    durationMinutes: durationMinutesSchema,
    /** For one student. In a group a personal price of a member wins. */
    price: lessonPriceSchema,
    format: lessonFormatSchema,
    meetUrl: meetUrlSchema.nullable().default(null),
  })
  .refine(({ studentId, groupId }) => (studentId === null) !== (groupId === null), { path: ["studentId"] });
export type CreateLessonInputType = z.infer<typeof createLessonInputSchema>;

export const setMeetLinkInputSchema = z.object({ id: z.uuid(), meetUrl: meetUrlSchema });
export type SetMeetLinkInputType = z.infer<typeof setMeetLinkInputSchema>;

export const lessonDefaultsDtoSchema = z.object({
  durationMinutes: z.int(),
  price: z.object({ amount: z.int(), currency: currencySchema }).nullable(),
});
export type LessonDefaultsDtoType = z.infer<typeof lessonDefaultsDtoSchema>;

export const LessonPeriod = { Upcoming: "upcoming", Past: "past" } as const;
export type LessonPeriodType = (typeof LessonPeriod)[keyof typeof LessonPeriod];

export const listLessonsInputSchema = paginationInputSchema.extend({
  period: z.enum(LessonPeriod),
  studentId: z.uuid().optional(),
});
export type ListLessonsInputType = z.infer<typeof listLessonsInputSchema>;

export const lessonListItemDtoSchema = z.object({
  id: z.uuid(),
  /** Who the lesson is with: the group, the student for a tutor, or the tutor for a student. */
  title: z.string(),
  topic: z.string().nullable(),
  startsAt: z.date(),
  endsAt: z.date(),
  format: lessonFormatSchema,
  status: lessonStatusSchema,
});
export type LessonListItemDtoType = z.infer<typeof lessonListItemDtoSchema>;

export const nextLessonDtoSchema = z.object({
  lesson: lessonListItemDtoSchema
    .omit({ title: true, status: true })
    .extend({ groupName: z.string().nullable(), tutorName: z.string() })
    .nullable(),
});
export type NextLessonDtoType = z.infer<typeof nextLessonDtoSchema>;

export const lessonPageSchema = createPageSchema(lessonListItemDtoSchema);
export type LessonPageType = z.infer<typeof lessonPageSchema>;

export const lessonDtoSchema = lessonListItemDtoSchema.extend({
  access: z.enum(LessonAccess),
  isTutor: z.boolean(),
  meetUrl: z.string().nullable(),
  seriesId: z.uuid().nullable(),
  cancelReason: z.string().nullable(),
  price: lessonPriceSchema,
  currency: currencySchema,
  summary: z.string().nullable(),
  /** A student sees only themselves here. */
  participants: z.array(
    z.object({
      studentId: z.uuid(),
      name: z.string(),
      price: z.int(),
      currency: currencySchema,
      isPresent: z.boolean(),
      isCharged: z.boolean(),
    }),
  ),
});
export type LessonDtoType = z.infer<typeof lessonDtoSchema>;

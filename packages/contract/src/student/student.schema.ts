import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";
import { createPageSchema, paginationInputSchema } from "#src/shared/pagination.schema";
import { textSchema } from "#src/shared/text.schema";

export const StudentStatus = { Active: "active", Archived: "archived" } as const;
export type StudentStatusType = (typeof StudentStatus)[keyof typeof StudentStatus];

export const StudentBalance = { Debt: "debt" } as const;
export type StudentBalanceType = (typeof StudentBalance)[keyof typeof StudentBalance];

export const SEARCH_MAX_LENGTH = 120;
export const NOTES_MAX_LENGTH = 20_000;

const nameSchema = textSchema.min(1).max(120);
const shortTextSchema = textSchema.min(1).max(120).nullable();
const emailSchema = z.email().max(254).nullable();
const phoneSchema = textSchema.min(1).max(40).nullable();

const studentFieldsSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  subject: shortTextSchema,
  level: shortTextSchema,
  goal: textSchema.min(1).max(2000).nullable(),
  lessonPrice: z.int().min(0).max(1_000_000_000).nullable(),
  currency: currencySchema,
  payerName: shortTextSchema,
  payerEmail: emailSchema,
  payerPhone: phoneSchema,
  notes: textSchema.min(1).max(NOTES_MAX_LENGTH).nullable(),
});

export const createStudentInputSchema = studentFieldsSchema.partial().required({ name: true });
export type CreateStudentInputType = z.infer<typeof createStudentInputSchema>;

export const updateStudentInputSchema = studentFieldsSchema.partial().extend({ id: z.uuid() });
export type UpdateStudentInputType = z.infer<typeof updateStudentInputSchema>;

export const archiveStudentInputSchema = z.object({ id: z.uuid(), cancelLessons: z.boolean() });
export type ArchiveStudentInputType = z.infer<typeof archiveStudentInputSchema>;

export const upcomingLessonsDtoSchema = z.object({ individual: z.int(), group: z.int() });
export type UpcomingLessonsDtoType = z.infer<typeof upcomingLessonsDtoSchema>;

export const studentDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  subject: z.string().nullable(),
  level: z.string().nullable(),
  goal: z.string().nullable(),
  lessonPrice: z.int().nullable(),
  currency: currencySchema,
  payerName: z.string().nullable(),
  payerEmail: z.string().nullable(),
  payerPhone: z.string().nullable(),
  notes: z.string().nullable(),
  archivedAt: z.date().nullable(),
  createdAt: z.date(),
});
export type StudentDtoType = z.infer<typeof studentDtoSchema>;

export const listStudentsInputSchema = paginationInputSchema.extend({
  search: textSchema.max(SEARCH_MAX_LENGTH).optional(),
  subject: textSchema.max(120).optional(),
  groupId: z.uuid().optional(),
  status: z.enum(StudentStatus).default(StudentStatus.Active),
  balance: z.enum(StudentBalance).optional(),
});
export type ListStudentsInputType = z.infer<typeof listStudentsInputSchema>;

const studentListItemSchema = studentDtoSchema.pick({ id: true, name: true, subject: true, createdAt: true }).extend({
  nextLessonAt: z.date().nullable(),
  debt: z.object({ amount: z.int(), currency: currencySchema }).nullable(),
});
export type StudentListItemType = z.infer<typeof studentListItemSchema>;

export const studentPageSchema = createPageSchema(studentListItemSchema);
export type StudentPageType = z.infer<typeof studentPageSchema>;

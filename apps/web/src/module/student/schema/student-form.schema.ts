import { createStudentInputSchema, type StudentDtoType } from "@workspace/contract/student/student.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { z } from "zod";

const EMPTY_TEXTS = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  level: "",
  goal: "",
  payerName: "",
  payerEmail: "",
  payerPhone: "",
};

export type StudentFormType = typeof EMPTY_TEXTS & { lessonPrice: number | null; currency: CurrencyType };

const toNullIfEmpty = ([field, value]: [string, unknown]) => [
  field,
  field !== "name" && typeof value === "string" && value.trim() === "" ? null : value,
];

export const studentFormSchema = z.preprocess(
  (form: StudentFormType) => Object.fromEntries(Object.entries(form).map(toNullIfEmpty)) as unknown,
  createStudentInputSchema,
);

export const createEmptyForm = (currency: CurrencyType): StudentFormType => ({
  ...EMPTY_TEXTS,
  lessonPrice: null,
  currency,
});

export const toStudentForm = (student: StudentDtoType): StudentFormType => ({
  name: student.name,
  email: student.email ?? "",
  phone: student.phone ?? "",
  subject: student.subject ?? "",
  level: student.level ?? "",
  goal: student.goal ?? "",
  payerName: student.payerName ?? "",
  payerEmail: student.payerEmail ?? "",
  payerPhone: student.payerPhone ?? "",
  lessonPrice: student.lessonPrice,
  currency: student.currency,
});

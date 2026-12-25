import type { FieldPath } from "react-hook-form";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import type { HomeworkFormType } from "@/module/homework/schema/homework-form.schema";

const errorFields = new Map<unknown, FieldPath<HomeworkFormType>>([
  [HomeworkErrorCode.NoStudents, "studentIds"],
  [HomeworkErrorCode.StudentUnavailable, "studentIds"],
  [HomeworkErrorCode.DueInPast, "dueDate"],
]);

export function getErrorField(error: unknown): FieldPath<HomeworkFormType> | "root" {
  const { data } = (error ?? {}) as { data?: { code?: unknown } | null };
  return errorFields.get(data?.code) ?? "root";
}

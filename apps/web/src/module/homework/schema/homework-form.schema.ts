import {
  type CreateHomeworkInputType,
  createHomeworkInputSchema,
  type HomeworkDtoType,
  HomeworkView,
} from "@workspace/contract/homework/homework.schema";
import { z } from "zod";
import { toLocalTime, toMoment } from "@/shared/format/zoned-time.format";

const END_OF_DAY = "23:59";

export const homeworkFormSchema = createHomeworkInputSchema.omit({ dueAt: true, isAssigned: true }).extend({
  dueDate: z.string().nullable(),
  dueTime: z.string().nullable(),
});
export type HomeworkFormType = z.infer<typeof homeworkFormSchema>;

export const EMPTY_HOMEWORK: HomeworkFormType = {
  title: "",
  description: "",
  links: [],
  fileIds: [],
  dueDate: null,
  dueTime: END_OF_DAY,
  groupId: null,
  studentIds: [],
  lessonId: null,
};

export function toFormValues(homework: HomeworkDtoType, timeZone: string): HomeworkFormType {
  const { title, description, links, files, dueAt, group, works, lesson, view } = homework;
  const content = { ...EMPTY_HOMEWORK, title, description, links, fileIds: files.map(({ id }) => id) };
  if (view === HomeworkView.Template) {
    return content;
  }

  const due = dueAt && toLocalTime(dueAt, timeZone);
  return {
    ...content,
    dueDate: due?.date ?? null,
    dueTime: due?.time ?? END_OF_DAY,
    groupId: group?.id ?? null,
    studentIds: works.map(({ studentId }) => studentId),
    lessonId: lesson?.id ?? null,
  };
}

export function toHomeworkInput(
  { dueDate, dueTime, ...values }: HomeworkFormType,
  isAssigned: boolean,
  timeZone: string,
): CreateHomeworkInputType {
  const dueAt = dueDate ? toMoment({ date: dueDate, time: dueTime ?? END_OF_DAY }, timeZone) : null;
  return { ...values, dueAt, isAssigned };
}

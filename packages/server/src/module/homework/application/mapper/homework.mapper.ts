import type { HomeworkListItemType } from "@workspace/contract/homework/homework.schema";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import {
  canSubmitThemselves,
  canUndoMark,
  getView,
  type HomeworkType,
  isEditable,
  isLate,
} from "#src/module/homework/domain/homework.entity";

type ReaderType = { homework: HomeworkRepositoryType; modules: Pick<HomeworkModulesPortType, "students" | "groups"> };

export async function toHomeworkListItems(
  { homework: repository, modules }: ReaderType,
  tutorId: string,
  rows: HomeworkType[],
): Promise<HomeworkListItemType[]> {
  const works = await repository.listWorks(rows.map(({ id }) => id));
  const [students, groupNames] = await Promise.all([
    modules.students.listOfTutor(tutorId, [...new Set(works.map(({ studentId }) => studentId))]),
    modules.groups.listNames(rows.flatMap(({ groupId }) => groupId ?? [])),
  ]);
  const studentsById = new Map(students.map((student) => [student.id, student]));

  return rows.map((homework) => {
    const { id, title, dueAt, assignedAt, createdAt, groupId } = homework;
    const groupName = groupId === null ? undefined : groupNames.get(groupId);
    return {
      id,
      view: getView(homework),
      title,
      dueAt,
      assignedAt,
      createdAt,
      group: groupId !== null && groupName !== undefined ? { id: groupId, name: groupName } : null,
      works: works
        .filter(({ homeworkId }) => homeworkId === id)
        .map((work) => {
          const student = studentsById.get(work.studentId);
          return {
            id: work.id,
            studentId: work.studentId,
            studentName: student?.name ?? "",
            status: work.status,
            submittedAt: work.submittedAt,
            isLate: isLate(work, dueAt),
            canMarkSubmitted:
              assignedAt !== null && isEditable(work) && student !== undefined && !canSubmitThemselves(student),
            canUndoMark: canUndoMark(work),
          };
        })
        .sort((a, b) => a.studentName.localeCompare(b.studentName)),
    };
  });
}

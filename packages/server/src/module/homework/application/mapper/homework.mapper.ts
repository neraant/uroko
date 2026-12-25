import type { HomeworkListItemType } from "@workspace/contract/homework/homework.schema";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { getView, type HomeworkType, isLate } from "#src/module/homework/domain/homework.entity";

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
  const studentNames = new Map(students.map(({ id, name }) => [id, name]));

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
        .map((work) => ({
          id: work.id,
          studentId: work.studentId,
          studentName: studentNames.get(work.studentId) ?? "",
          status: work.status,
          submittedAt: work.submittedAt,
          isLate: isLate(work, dueAt),
        }))
        .sort((a, b) => a.studentName.localeCompare(b.studentName)),
    };
  });
}

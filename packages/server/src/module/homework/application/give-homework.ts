import { randomUUID } from "node:crypto";
import type { CreateHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import type { HomeworkType } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

type AudienceType = Pick<CreateHomeworkInputType, "groupId" | "studentIds" | "lessonId" | "isAssigned">;

/** Saves who gets the homework and, once it is assigned, tells the students who have just got it. */
export async function giveHomework(
  unit: HomeworkUnitType,
  tutor: WorkspaceType,
  saved: HomeworkType,
  audience: AudienceType,
): Promise<void> {
  const now = new Date();
  const wasAssigned = saved.assignedAt !== null;
  const { groupId, lessonId } = audience;
  const homework = { ...saved, groupId, lessonId, assignedAt: saved.assignedAt ?? (audience.isAssigned ? now : null) };
  const studentIds = [...new Set(audience.studentIds)];

  if (homework.assignedAt && studentIds.length === 0) {
    throw HomeworkErrors.noStudents();
  }
  if (homework.assignedAt && !wasAssigned && homework.dueAt && homework.dueAt <= now) {
    throw HomeworkErrors.dueInPast();
  }
  if (lessonId !== null && lessonId !== saved.lessonId) {
    const lesson = await unit.modules.lessons.find(lessonId);
    if (lesson?.tutorId !== homework.tutorId) {
      throw HomeworkErrors.lessonUnavailable();
    }
  }

  const works = await unit.homework.listWorks([homework.id]);
  const newStudentIds = studentIds.filter((id) => works.every(({ studentId }) => studentId !== id));
  // A student who has left the group or gone to the archive keeps the homework they already have.
  const keepsOldStudents = wasAssigned && groupId === saved.groupId;
  await checkStudents(unit, homework, keepsOldStudents ? newStudentIds : studentIds);

  const removedWorks = works.filter(({ studentId }) => !studentIds.includes(studentId));
  if (removedWorks.some(({ submittedAt }) => submittedAt !== null)) {
    throw HomeworkErrors.hasSubmissions();
  }

  const newWorks = newStudentIds.map((studentId) => ({ id: randomUUID(), homeworkId: homework.id, studentId }));
  await unit.homework.update(homework);
  await unit.homework.deleteWorks(removedWorks.map(({ id }) => id));
  await unit.homework.insertWorks(newWorks);

  if (homework.assignedAt) {
    const keptWorks = works.filter((work) => !removedWorks.includes(work));
    await notifyStudents(unit, tutor, homework, wasAssigned ? newWorks : [...keptWorks, ...newWorks]);
    await unit.outbox.rescheduleSweep();
  }
}

async function checkStudents({ modules }: HomeworkUnitType, homework: HomeworkType, ids: string[]): Promise<void> {
  const { tutorId, groupId } = homework;
  const students = await modules.students.listOfTutor(tutorId, ids);
  if (students.length !== ids.length || students.some(({ isArchived }) => isArchived)) {
    throw HomeworkErrors.studentUnavailable();
  }

  if (groupId !== null) {
    const group = await modules.groups.findOfTutor(tutorId, groupId);
    const memberIds = new Set(group?.members.map(({ studentId }) => studentId));
    if (!group || ids.some((id) => !memberIds.has(id))) {
      throw HomeworkErrors.studentUnavailable();
    }
  }
}

async function notifyStudents(
  { modules, notify }: HomeworkUnitType,
  tutor: WorkspaceType,
  { id, tutorId, title, dueAt }: HomeworkType,
  works: { id: string; studentId: string }[],
): Promise<void> {
  const students = await modules.students.listOfTutor(
    tutorId,
    works.map(({ studentId }) => studentId),
  );

  for (const { userId, access, id: studentId } of students) {
    const work = works.find((candidate) => candidate.studentId === studentId);
    if (work && userId !== null && access === "active") {
      await notify({
        type: NotificationType.HomeworkAssigned,
        data: { homework: { id, title, tutorName: tutor.name }, dueAt },
        userId,
        studentId,
        uniqueKey: `homeworkAssigned:${work.id}`,
      });
    }
  }
}

import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type {
  LessonAudienceIdsType,
  LessonPeoplePortType,
  LessonStudentType,
} from "#src/module/lesson/application/port/lesson.port";
import type { LessonAudienceType } from "#src/module/lesson/domain/lesson.entity";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export type LoadedAudienceType = {
  audience: LessonAudienceType;
  currency: CurrencyType;
  groupName: string | null;
  students: LessonStudentType[];
};

export class LessonAudienceQuery {
  constructor(private readonly people: Pick<LessonPeoplePortType, "students" | "groups">) {}

  async load(tutorId: string, { studentId, groupId }: LessonAudienceIdsType): Promise<LoadedAudienceType> {
    if (groupId !== null) {
      return this.loadGroup(tutorId, groupId);
    }
    const [student] = studentId === null ? [] : await this.people.students.listOfTutor(tutorId, [studentId]);
    if (!student) {
      throw LessonErrors.audienceNotFound();
    }
    if (student.isArchived) {
      throw LessonErrors.studentArchived();
    }
    return {
      audience: { studentId: student.id, groupId: null },
      currency: student.currency,
      groupName: null,
      students: [student],
    };
  }

  private async loadGroup(tutorId: string, groupId: string): Promise<LoadedAudienceType> {
    const group = await this.people.groups.findOfTutor(tutorId, groupId);
    if (!group) {
      throw LessonErrors.audienceNotFound();
    }
    const members = group.members
      .filter(({ isArchived }) => !isArchived)
      .map(({ studentId, personalPrice }) => ({ studentId, personalPrice }));
    return {
      audience: { studentId: null, groupId, members },
      currency: group.currency,
      groupName: group.name,
      students: await this.people.students.listOfTutor(
        tutorId,
        members.map(({ studentId }) => studentId),
      ),
    };
  }
}

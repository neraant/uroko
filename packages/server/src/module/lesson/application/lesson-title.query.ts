import type { LessonAudienceIdsType, LessonPeoplePortType } from "#src/module/lesson/application/port/lesson.port";

type TitledLessonType = LessonAudienceIdsType & { tutorId: string };
type GetTitleType = (lesson: TitledLessonType) => string;

const unique = (ids: (string | null)[]): string[] => [...new Set(ids.filter((id) => id !== null))];

export class LessonTitleQuery {
  constructor(private readonly getPeople: () => LessonPeoplePortType) {}

  async forTutor(
    tutorId: string,
    lessons: LessonAudienceIdsType[],
  ): Promise<(lesson: LessonAudienceIdsType) => string> {
    const { students, groups } = this.getPeople();
    const groupNames = await groups.listNames(unique(lessons.map(({ groupId }) => groupId)));
    const relations = await students.listOfTutor(tutorId, unique(lessons.map(({ studentId }) => studentId)));
    const studentNames = new Map(relations.map(({ id, name }) => [id, name]));

    return ({ studentId, groupId }) => groupNames.get(groupId ?? "") ?? studentNames.get(studentId ?? "") ?? "";
  }

  async forStudent(lessons: TitledLessonType[]): Promise<GetTitleType> {
    const { users, groups } = this.getPeople();
    const groupNames = await groups.listNames(unique(lessons.map(({ groupId }) => groupId)));
    const tutors = await Promise.all(
      unique(lessons.map(({ tutorId }) => tutorId)).map((tutorId) => users.findWorkspace(tutorId)),
    );
    const tutorNames = new Map(tutors.flatMap((tutor) => (tutor ? [[tutor.userId, tutor.name] as const] : [])));

    return ({ tutorId, groupId }) => groupNames.get(groupId ?? "") ?? tutorNames.get(tutorId) ?? "";
  }
}

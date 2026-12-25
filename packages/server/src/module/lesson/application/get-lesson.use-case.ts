import type { LessonDtoType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import type { LessonTitleQuery } from "#src/module/lesson/application/lesson-title.query";
import type { LessonPeoplePortType } from "#src/module/lesson/application/port/lesson.port";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export class GetLessonUseCase {
  constructor(
    private readonly access: Pick<LessonAccessQuery, "open">,
    private readonly titles: LessonTitleQuery,
    private readonly getPeople: () => LessonPeoplePortType,
  ) {}

  async execute(scope: ScopeType, { id }: { id: string }): Promise<LessonDtoType> {
    const opened = await this.access.open(scope, id);
    if (!opened) {
      throw LessonErrors.notFound();
    }
    const { lesson, access, studentId } = opened;
    const isTutor = studentId === null;
    const visible = lesson.participants.filter((participant) => isTutor || participant.studentId === studentId);
    const students = await this.getPeople().students.listOfTutor(
      lesson.tutorId,
      visible.map((participant) => participant.studentId),
    );
    const names = new Map(students.map(({ id: key, name }) => [key, name]));
    const getTitle = isTutor
      ? await this.titles.forTutor(lesson.tutorId, [lesson])
      : await this.titles.forStudent([lesson]);

    return {
      id: lesson.id,
      title: getTitle(lesson),
      topic: lesson.topic,
      startsAt: lesson.startsAt,
      endsAt: lesson.endsAt,
      format: lesson.format,
      status: lesson.status,
      access,
      isTutor,
      participants: visible.map((participant) => ({
        studentId: participant.studentId,
        name: names.get(participant.studentId) ?? "",
        price: participant.price,
        currency: participant.currency,
      })),
    };
  }
}

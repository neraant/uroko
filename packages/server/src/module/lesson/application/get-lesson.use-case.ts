import { LessonAccess, type LessonDtoType } from "@workspace/contract/lesson/lesson.schema";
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
    const priced = pickPrice(isTutor ? lesson.participants : visible);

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
      meetUrl: isTutor ? lesson.meetUrl : null,
      seriesId: lesson.seriesId,
      cancelReason: lesson.cancelReason,
      price: priced.price,
      currency: priced.currency,
      summary: access === LessonAccess.History ? null : lesson.summary,
      participants: visible.map((participant) => ({
        studentId: participant.studentId,
        name: names.get(participant.studentId) ?? "",
        price: participant.price,
        currency: participant.currency,
        isPresent: participant.isPresent,
        isCharged: participant.isCharged,
      })),
    };
  }
}

function pickPrice(participants: { price: number; currency: LessonDtoType["currency"] }[]): {
  price: number;
  currency: LessonDtoType["currency"];
} {
  const counts = new Map<string, { price: number; currency: LessonDtoType["currency"]; count: number }>();
  for (const participant of participants) {
    const key = `${participant.price}:${participant.currency}`;
    const current = counts.get(key);
    counts.set(key, { price: participant.price, currency: participant.currency, count: (current?.count ?? 0) + 1 });
  }
  const chosen = [...counts.values()].toSorted((a, b) => b.count - a.count)[0];
  return chosen ?? { price: 0, currency: "EUR" };
}

import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { TimeRangeType } from "#src/module/lesson/application/port/lesson.port";
import type { SeriesContextType } from "#src/module/lesson/application/port/lesson-series.port";
import type { EditableLessonType } from "#src/module/lesson/domain/lesson-series.entity";

type NotifyContextType = Pick<SeriesContextType, "people" | "notifyChanged">;

export type LessonChangeType = { lesson: EditableLessonType; previous: TimeRangeType };

type NoticeType = { tutor: WorkspaceType; reason: string | undefined; now: Date };

export async function notifyRescheduled(
  context: NotifyContextType,
  { changes, now, ...notice }: NoticeType & { changes: LessonChangeType[] },
): Promise<void> {
  const moved = changes
    .filter(({ lesson, previous }) => !isSameTime(lesson, previous))
    .filter(({ lesson, previous }) => lesson.endsAt > now || previous.endsAt > now);
  const previousTimes = new Map(moved.map(({ lesson, previous }) => [lesson.id, previous]));

  await notifyParticipants(context, {
    ...notice,
    lessons: moved.map(({ lesson }) => lesson),
    describe: ({ id, startsAt, endsAt }) => ({
      change: "rescheduled",
      previous: pickTime(previousTimes.get(id) ?? { startsAt, endsAt }),
    }),
  });
}

export async function notifyCancelled(
  context: NotifyContextType,
  { lessons, now, ...notice }: NoticeType & { lessons: EditableLessonType[] },
): Promise<void> {
  await notifyParticipants(context, {
    ...notice,
    lessons: lessons.filter(({ endsAt }) => endsAt > now),
    describe: () => ({ change: "cancelled" }),
  });
}

type ParticipantsNoticeType = Omit<NoticeType, "now"> & {
  lessons: EditableLessonType[];
  describe: (
    lesson: EditableLessonType,
  ) => { change: "rescheduled"; previous: TimeRangeType } | { change: "cancelled" };
};

async function notifyParticipants(
  { people, notifyChanged }: NotifyContextType,
  { tutor, lessons, reason, describe }: ParticipantsNoticeType,
): Promise<void> {
  const ordered = lessons.toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const studentIds = new Set(ordered.flatMap(({ participants }) => participants.map(({ studentId }) => studentId)));
  const students = await people.students.listOfTutor(tutor.userId, [...studentIds]);
  const groupNames = await people.groups.listNames([...new Set(ordered.flatMap(({ groupId }) => groupId ?? []))]);

  for (const { id: studentId, userId, name } of students) {
    const [first, ...others] = ordered.filter(({ participants }) =>
      participants.some((participant) => participant.studentId === studentId),
    );
    if (!first || userId === null) continue;

    await notifyChanged({
      ...describe(first),
      userId,
      studentId,
      lesson: {
        id: first.id,
        ...pickTime(first),
        topic: first.topic,
        tutorName: tutor.name,
        studentName: first.groupId === null ? name : null,
        groupName: groupNames.get(first.groupId ?? "") ?? null,
      },
      isSeries: others.length > 0,
      reason: reason || null,
    });
  }
}

const pickTime = ({ startsAt, endsAt }: TimeRangeType): TimeRangeType => ({ startsAt, endsAt });

const isSameTime = (left: TimeRangeType, right: TimeRangeType): boolean =>
  left.startsAt.getTime() === right.startsAt.getTime() && left.endsAt.getTime() === right.endsAt.getTime();

import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type {
  LessonPortType,
  ReminderPeoplePortType,
  SendReminderType,
  StartingLessonType,
} from "#src/module/notification/application/port/reminder.port";
import {
  findEarliest,
  HOUR_MS,
  isLessonReminderNeeded,
  LESSON_REMINDERS,
  shift,
  shiftRange,
} from "#src/module/notification/domain/reminder.policy";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { SweepStepType } from "#src/shared/outbox/outbox.port";

type HoursBeforeType = (typeof LESSON_REMINDERS)[number]["hoursBefore"];

type LessonReminderDepsType = {
  lessons: Pick<LessonPortType, "listStarting" | "findNextStart">;
  people: ReminderPeoplePortType;
  send: SendReminderType;
  logger: Pick<LoggerType, "error">;
};

export class LessonReminder implements SweepStepType {
  readonly name = "remind-about-lessons";

  constructor(private readonly deps: LessonReminderDepsType) {}

  async run(now: Date): Promise<void> {
    const { lessons, logger } = this.deps;
    for (const { hoursBefore, skipIfLateByHours } of LESSON_REMINDERS) {
      const until = shift(now, hoursBefore * HOUR_MS);
      for (const lesson of await lessons.listStarting({ after: shift(until, -skipIfLateByHours * HOUR_MS), until })) {
        if (!isLessonReminderNeeded(lesson, hoursBefore)) {
          continue;
        }
        try {
          await this.remind(lesson, hoursBefore);
        } catch (err) {
          logger.error({ err, lessonId: lesson.id }, "lesson reminder not sent");
        }
      }
    }
  }

  async nextDue(after: Date, until: Date): Promise<Date | null> {
    const dueTimes = await Promise.all(
      LESSON_REMINDERS.map(async ({ hoursBefore }) => {
        const ms = hoursBefore * HOUR_MS;
        const startsAt = await this.deps.lessons.findNextStart(shiftRange({ after, until }, ms));
        return startsAt && shift(startsAt, -ms);
      }),
    );
    return findEarliest(dueTimes);
  }

  private async remind(lesson: StartingLessonType, hoursBefore: HoursBeforeType): Promise<void> {
    const { people, send } = this.deps;
    const { id, tutorId, groupId, topic, startsAt, endsAt, participants } = lesson;
    const tutor = await people.findTutor(tutorId);
    if (!tutor) {
      return;
    }
    const students = await people.listStudents(
      tutorId,
      participants.map(({ studentId }) => studentId),
    );
    const groupName = groupId && ((await people.listGroupNames([groupId])).get(groupId) ?? null);
    const isUrokoCall = lesson.format === LessonFormat.Uroko;
    const describe = (studentName: string | null) => ({
      hoursBefore,
      isUrokoCall,
      lesson: {
        id,
        topic,
        startsAt,
        endsAt,
        tutorName: tutor.name,
        studentName: groupId === null ? studentName : null,
        groupName,
      },
    });
    const uniqueKey = `lesson-reminder:${id}:${startsAt.toISOString()}:${hoursBefore}`;

    await send({
      type: NotificationType.LessonReminder,
      data: { ...describe(students[0]?.name ?? null), recipientRole: "tutor" },
      userId: tutorId,
      studentId: null,
      uniqueKey,
    });
    for (const { id: studentId, userId, name, access } of students) {
      if (userId !== null && access === "active") {
        await send({
          type: NotificationType.LessonReminder,
          data: { ...describe(name), recipientRole: "student" },
          userId,
          studentId,
          uniqueKey,
        });
      }
    }
  }
}

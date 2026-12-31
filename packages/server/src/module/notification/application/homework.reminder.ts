import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type {
  DeadlinePortType,
  ReminderPeoplePortType,
  SendReminderType,
} from "#src/module/notification/application/port/reminder.port";
import {
  HOMEWORK_REMINDER_MS,
  isHomeworkReminderNeeded,
  shift,
  shiftRange,
} from "#src/module/notification/domain/reminder.policy";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { SweepStepType } from "#src/shared/outbox/outbox.port";

type HomeworkReminderDepsType = {
  deadlines: Pick<DeadlinePortType, "listUnsubmitted" | "findNextDueAt">;
  people: Pick<ReminderPeoplePortType, "listStudents" | "findTutor">;
  send: SendReminderType;
  logger: Pick<LoggerType, "error">;
};

export class HomeworkReminder implements SweepStepType {
  readonly name = "remind-about-homework";

  constructor(private readonly deps: HomeworkReminderDepsType) {}

  async run(now: Date): Promise<void> {
    const { deadlines, logger } = this.deps;
    for (const work of await deadlines.listUnsubmitted({ after: now, until: shift(now, HOMEWORK_REMINDER_MS) })) {
      if (!isHomeworkReminderNeeded(work)) {
        continue;
      }
      try {
        await this.remind(work);
      } catch (err) {
        logger.error({ err, homeworkId: work.homeworkId }, "homework reminder not sent");
      }
    }
  }

  async nextDue(after: Date, until: Date): Promise<Date | null> {
    const dueAt = await this.deps.deadlines.findNextDueAt(shiftRange({ after, until }, HOMEWORK_REMINDER_MS));
    return dueAt && shift(dueAt, -HOMEWORK_REMINDER_MS);
  }

  private async remind({
    homeworkId,
    title,
    tutorId,
    studentId,
    dueAt,
  }: Awaited<ReturnType<DeadlinePortType["listUnsubmitted"]>>[number]): Promise<void> {
    const { people, send } = this.deps;
    const [student] = await people.listStudents(tutorId, [studentId]);
    if (!student || student.userId === null || student.access !== "active") {
      return;
    }
    const tutor = await people.findTutor(tutorId);
    await send({
      type: NotificationType.HomeworkDueSoon,
      data: { homework: { id: homeworkId, title, tutorName: tutor?.name ?? "" }, dueAt },
      userId: student.userId,
      studentId,
      uniqueKey: `homework-due-soon:${homeworkId}:${dueAt.toISOString()}`,
    });
  }
}

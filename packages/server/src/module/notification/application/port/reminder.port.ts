import type { LessonFormatType, LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";

export type RangeType = { after: Date; until: Date };

type LessonType = {
  id: string;
  tutorId: string;
  groupId: string | null;
  startsAt: Date;
  endsAt: Date;
  format: LessonFormatType;
  status: LessonStatusType;
  topic: string | null;
  participants: { studentId: string }[];
};
export type StartingLessonType = LessonType & { createdAt: Date; lastEditedAt: Date };

export type LessonPortType = {
  find(id: string): Promise<LessonType | null>;
  listStarting(range: RangeType): Promise<StartingLessonType[]>;
  findNextStart(range: RangeType): Promise<Date | null>;
};

type UnsubmittedWorkType = {
  homeworkId: string;
  title: string;
  tutorId: string;
  studentId: string;
  dueAt: Date;
  givenAt: Date;
};

export type DeadlinePortType = {
  listUnsubmitted(range: RangeType): Promise<UnsubmittedWorkType[]>;
  findUnsubmitted(work: { homeworkId: string; studentId: string }): Promise<UnsubmittedWorkType | null>;
  findNextDueAt(range: RangeType): Promise<Date | null>;
};

type UnreadMessageType = { id: string; chatId: string; userId: string; createdAt: Date };

export type UnreadPortType = {
  listUncheckedMessages(range: RangeType): Promise<UnreadMessageType[]>;
  keepVisible(messages: UnreadMessageType[]): Promise<UnreadMessageType[]>;
  listChats(userId: string): Promise<{ id: string; name: string; unreadCount: number }[]>;
};

export type ReminderPeoplePortType = {
  listStudents(
    tutorId: string,
    ids: string[],
  ): Promise<{ id: string; userId: string | null; name: string; access: "active" | "archived" | "disconnected" }[]>;
  listGroupNames(ids: string[]): Promise<Map<string, string>>;
  findTutor(userId: string): Promise<{ name: string } | null>;
};

export type SendReminderType = (notification: NewNotificationType) => Promise<void>;

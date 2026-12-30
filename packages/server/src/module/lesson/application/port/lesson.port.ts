import type {
  LessonFormatType,
  LessonPeriodType,
  LessonStatusType,
  OverlapDtoType,
} from "@workspace/contract/lesson/lesson.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { CompleteIfEndedType } from "#src/module/lesson/application/port/lesson-outcome.port";
import type { LessonMemberType, LessonParticipantType, LessonType } from "#src/module/lesson/domain/lesson.entity";
import type { AppEventType } from "#src/shared/event/app.event";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type TimeRangeType = { startsAt: Date; endsAt: Date };

export type GroupLessonsQueryType = { groupId: string; after: Date };

export type ListLessonsQueryType = {
  tutorId?: string;
  studentIds?: string[];
  period: LessonPeriodType;
  now: Date;
  after?: KeysetType;
  limit: number;
};

export type LessonAudienceIdsType = { studentId: string | null; groupId: string | null };

export type LessonSummaryType = LessonAudienceIdsType &
  TimeRangeType & {
    id: string;
    tutorId: string;
    topic: string | null;
    format: LessonFormatType;
    status: LessonStatusType;
  };

export type OverlapType =
  ({ kind: "lesson"; id: string } & LessonAudienceIdsType & TimeRangeType) | (OverlapDtoType & { kind: "busy" });

export type LessonRepositoryType = {
  insert(lesson: LessonType): Promise<void>;
  /** Creating a lesson of a group and changing its members wait for each other until the end of the transaction. */
  lockGroup(groupId: string): Promise<void>;
  list(query: ListLessonsQueryType): Promise<LessonSummaryType[]>;
  findOverlaps(tutorId: string, range: TimeRangeType): Promise<OverlapType[]>;
  findForUpdate(id: string): Promise<Pick<LessonType, "id" | "tutorId" | "status"> | null>;
  updateTime(id: string, startsAt: Date, endsAt: Date): Promise<void>;
  listUpcomingOfGroupForUpdate(query: GroupLessonsQueryType): Promise<LessonType[]>;
  addParticipant(lessonIds: string[], participant: LessonParticipantType): Promise<void>;
  removeParticipant(lessonIds: string[], studentId: string): Promise<void>;
};

export type LessonStudentType = {
  id: string;
  userId: string | null;
  name: string;
  currency: CurrencyType;
  isArchived: boolean;
};

export type LessonPeoplePortType = {
  students: {
    listOfTutor(tutorId: string, ids: string[]): Promise<LessonStudentType[]>;
    listOfUser(userId: string): Promise<LessonStudentType[]>;
  };
  groups: {
    findOfTutor(
      tutorId: string,
      id: string,
    ): Promise<{
      name: string;
      currency: CurrencyType;
      members: (LessonMemberType & { isArchived: boolean })[];
    } | null>;
    listNames(ids: string[]): Promise<Map<string, string>>;
  };
  users: { findWorkspace(userId: string): Promise<WorkspaceType | null> };
};

export type TutorDefaultsPortType = {
  findTutorDefaults(
    tutorId: string,
  ): Promise<{ currency: CurrencyType; lessonDurationMinutes: number; lessonPrice: number | null } | null>;
};

export type LessonTransactionType = <T>(
  work: (context: {
    lessons: LessonRepositoryType;
    people: LessonPeoplePortType;
    notifyCreated: (notice: LessonCreatedNoticeType) => Promise<void>;
    publish: (event: AppEventType<"lesson.changed">) => Promise<void>;
    completeIfEnded: CompleteIfEndedType;
    outbox: Pick<OutboxPortType, "rescheduleSweep">;
  }) => Promise<T>,
) => Promise<T>;

export type LessonCreatedNoticeType = {
  userId: string;
  studentId: string;
  lesson: TimeRangeType & { id: string; tutorName: string; studentName: string | null; groupName: string | null };
};

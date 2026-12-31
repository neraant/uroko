import type { HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";
import type {
  HomeworkType,
  HomeworkWorkType,
  ReviewedVersionType,
  WorkReviewType,
  WorkVersionType,
} from "#src/module/homework/domain/homework.entity";
import type { FilePortType } from "#src/shared/file/file.port";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type ListHomeworkQueryType = {
  tutorId: string;
  view: HomeworkViewType;
  studentId?: string;
  lessonId?: string;
  after?: KeysetType;
  limit: number;
};

export const LAST_DUE_DATE = new Date("9999-12-31T00:00:00Z");

export type GivenHomeworkType = { homework: HomeworkType; work: HomeworkWorkType };

export type UnsubmittedWorkType = {
  homeworkId: string;
  title: string;
  tutorId: string;
  studentId: string;
  dueAt: Date;
  givenAt: Date;
};

export type DueRangeType = { after: Date; until: Date };

export type HomeworkDeadlineRepositoryType = {
  listUnsubmitted(range: DueRangeType): Promise<UnsubmittedWorkType[]>;
  findUnsubmitted(work: { homeworkId: string; studentId: string }): Promise<UnsubmittedWorkType | null>;
  findNextDueAt(range: DueRangeType): Promise<Date | null>;
};

export type HomeworkRepositoryType = {
  insert(homework: HomeworkType): Promise<void>;
  find(id: string): Promise<HomeworkType | null>;
  findOfTutor(id: string, tutorId: string): Promise<HomeworkType | null>;
  findOfTutorForUpdate(id: string, tutorId: string): Promise<HomeworkType | null>;
  update(homework: HomeworkType): Promise<void>;
  delete(id: string): Promise<void>;
  list(query: ListHomeworkQueryType): Promise<HomeworkType[]>;
  listGiven(query: {
    studentIds: string[];
    lessonId?: string;
    after?: KeysetType;
    limit: number;
  }): Promise<GivenHomeworkType[]>;
  listUnfinished(query: { studentIds: string[]; after?: KeysetType; limit: number }): Promise<GivenHomeworkType[]>;
  findGiven(id: string, studentIds: string[]): Promise<GivenHomeworkType | null>;
  listWorks(homeworkIds: string[]): Promise<HomeworkWorkType[]>;
  lock(id: string): Promise<void>;
  findGivenByWork(workId: string): Promise<GivenHomeworkType | null>;
  findGivenByVersion(versionId: string): Promise<GivenHomeworkType | null>;
  updateWork(work: Pick<HomeworkWorkType, "id" | "status" | "submittedAt">): Promise<void>;
  findDraftText(workId: string): Promise<string>;
  saveDraftText(workId: string, text: string): Promise<void>;
  findLatestVersion(workId: string): Promise<Omit<WorkVersionType, "submittedBy"> | null>;
  listToReview(query: { tutorId: string; after?: KeysetType; limit: number }): Promise<GivenHomeworkType[]>;
  listVersions(workId: string): Promise<ReviewedVersionType[]>;
  insertReview(review: { id: string; versionId: string; reviewedBy: string }): Promise<void>;
  updateReview(review: WorkReviewType & { reviewedBy: string }): Promise<void>;
  findGivenByReview(reviewId: string): Promise<(GivenHomeworkType & { isCompleted: boolean }) | null>;
  insertVersion(version: WorkVersionType): Promise<void>;
  deleteVersion(id: string): Promise<void>;
  insertWorks(works: Pick<HomeworkWorkType, "id" | "homeworkId" | "studentId">[]): Promise<void>;
  deleteWorks(ids: string[]): Promise<void>;
};

type StudentType = {
  id: string;
  tutorId: string;
  userId: string | null;
  name: string;
  access: "active" | "archived" | "disconnected";
  isArchived: boolean;
};

export type HomeworkModulesPortType = {
  students: {
    listOfTutor(tutorId: string, ids: string[]): Promise<StudentType[]>;
    listOfUser(userId: string): Promise<StudentType[]>;
  };
  groups: {
    findOfTutor(tutorId: string, id: string): Promise<{ members: { studentId: string }[] } | null>;
    listNames(ids: string[]): Promise<Map<string, string>>;
  };
  lessons: {
    find(id: string): Promise<{ id: string; tutorId: string; startsAt: Date; topic: string | null } | null>;
  };
  tutors: { findWorkspace(userId: string): Promise<{ name: string } | null> };
  files: Pick<FilePortType, "listFiles">;
};

export type HomeworkUnitType = {
  homework: HomeworkRepositoryType;
  modules: Omit<HomeworkModulesPortType, "tutors" | "files">;
  files: FilePortType;
  notify: (
    notification: NotificationContentType & { userId: string; studentId: string | null; uniqueKey: string },
  ) => Promise<void>;
  outbox: Pick<OutboxPortType, "rescheduleSweep">;
};

export type HomeworkTransactionType = <T>(work: (unit: HomeworkUnitType) => Promise<T>) => Promise<T>;

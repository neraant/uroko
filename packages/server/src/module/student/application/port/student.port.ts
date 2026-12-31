import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { StudentStatusType, UpcomingLessonsDtoType } from "@workspace/contract/student/student.schema";
import type { StudentType } from "#src/module/student/domain/student.entity";
import type { AppEventType } from "#src/shared/event/app.event";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type ListStudentsQueryType = {
  tutorId: string;
  status: StudentStatusType;
  search?: string;
  subject?: string;
  ids?: string[];
  after?: KeysetType;
  limit: number;
};

export type StudentRowType = Pick<StudentType, "id" | "name" | "subject" | "currency" | "createdAt">;

export type StudentRepositoryType = {
  insert(student: StudentType): Promise<void>;
  findById(id: string): Promise<StudentType | null>;
  findByIdForUpdate(id: string): Promise<StudentType | null>;
  findByIdForArchiving(id: string): Promise<StudentType | null>;
  update(student: StudentType): Promise<void>;
  listByTutor(query: ListStudentsQueryType): Promise<StudentRowType[]>;
  listIds(tutorId: string): Promise<string[]>;
  listSubjects(tutorId: string): Promise<string[]>;
};

export type StudentTransactionType<TPorts> = <T>(
  work: (context: { students: StudentRepositoryType } & TPorts) => Promise<T>,
) => Promise<T>;

export type ReleaseLessonsType = (
  scope: ScopeType,
  input: { studentId: string; cancelLessons: boolean },
) => Promise<void>;

export type ArchivePortsType = {
  releaseLessons: ReleaseLessonsType;
  publish: (event: AppEventType<"student.archived" | "student.restored">) => Promise<void>;
};

export type AccountPortType = {
  hasRecords(studentId: string): Promise<boolean>;
};

export type BalancePortType = {
  getBalances(studentIds: string[]): Promise<Map<string, number>>;
};

export type GroupPortType = {
  findOfTutor(tutorId: string, id: string): Promise<{ members: { studentId: string }[] } | null>;
};

export type LessonPortType = {
  listNext(studentIds: string[]): Promise<Map<string, { startsAt: Date }>>;
  countUpcoming(studentId: string): Promise<UpcomingLessonsDtoType>;
};

export type ProfilePortType = {
  findTutorDefaults(tutorId: string): Promise<{ currency: CurrencyType } | null>;
};

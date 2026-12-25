import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { StudentStatusType } from "@workspace/contract/student/student.schema";
import type { StudentType } from "#src/module/student/domain/student.entity";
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
  update(student: StudentType): Promise<void>;
  listByTutor(query: ListStudentsQueryType): Promise<StudentRowType[]>;
  listIds(tutorId: string): Promise<string[]>;
  listSubjects(tutorId: string): Promise<string[]>;
};

export type StudentTransactionType = <T>(
  work: (repos: { students: StudentRepositoryType; accounts: AccountPortType }) => Promise<T>,
) => Promise<T>;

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
};

export type ProfilePortType = {
  findTutorDefaults(tutorId: string): Promise<{ currency: CurrencyType } | null>;
};

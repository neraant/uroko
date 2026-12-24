import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { StudentStatusType } from "@workspace/contract/student/student.schema";
import type { StudentType } from "#src/module/student/domain/student.entity";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type ListStudentsQueryType = {
  tutorId: string;
  status: StudentStatusType;
  search?: string;
  subject?: string;
  onlyIds?: string[];
  exceptIds?: string[];
  after?: KeysetType;
  limit: number;
};

export type StudentRowType = Pick<StudentType, "id" | "name" | "subject" | "createdAt">;

export type StudentRepositoryType = {
  insert(student: StudentType): Promise<void>;
  findById(id: string): Promise<StudentType | null>;
  findByIdForUpdate(id: string): Promise<StudentType | null>;
  update(student: StudentType): Promise<void>;
  listByTutor(query: ListStudentsQueryType): Promise<StudentRowType[]>;
  listSubjects(tutorId: string): Promise<string[]>;
  listByUser(userId: string): Promise<StudentType[]>;
};

export type StudentTransactionType = <T>(
  work: (repos: { students: StudentRepositoryType }) => Promise<T>,
) => Promise<T>;

export type StudentDebtType = { studentId: string; amount: number; currency: CurrencyType };

export type BillingPortType = {
  listDebts(tutorId: string): Promise<StudentDebtType[]>;
  hasRecords(studentId: string): Promise<boolean>;
};

export type LessonPortType = {
  findNextLessons(studentIds: string[]): Promise<Map<string, Date>>;
};

export type TutorSettingsPortType = {
  getTutorSettings(tutorId: string): Promise<{ currency: CurrencyType }>;
};

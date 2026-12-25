import type { AccountChargeType } from "@workspace/contract/billing/account.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";

export type AccountChargeRowType = Omit<AccountChargeType, "due" | "covered" | "state"> & {
  studentId: string;
  createdAt: Date;
};

export type AccountRepositoryType = {
  listCharges(studentIds: string[]): Promise<AccountChargeRowType[]>;
  sumPayments(studentIds: string[]): Promise<Map<string, number>>;
  hasRecords(studentId: string): Promise<boolean>;
};

type AccountStudentType = { id: string; tutorId: string; name: string; currency: CurrencyType };

export type AccountStudentPortType = {
  listOfTutor(tutorId: string, ids: string[]): Promise<AccountStudentType[]>;
  /** Leaves out the tutors who disconnected the student. */
  listOfUser(userId: string): Promise<AccountStudentType[]>;
};

export type LessonPortType = {
  /** `null` if there is no such lesson or it is closed for the workspace. `studentId` is `null` for its tutor. */
  open(
    scope: ScopeType,
    lessonId: string,
  ): Promise<{ lesson: { tutorId: string; participants: { studentId: string }[] }; studentId: string | null } | null>;
};

export type TutorPortType = {
  findName(tutorId: string): Promise<string | null>;
};

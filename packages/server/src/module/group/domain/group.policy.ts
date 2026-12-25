import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { GroupMemberType } from "#src/module/group/domain/group.entity";
import { GroupErrors } from "#src/module/group/domain/group.error";

type GroupStudentType = { id: string; currency: CurrencyType; isArchived: boolean };

export function assertPricesAreKnown(
  groupCurrency: CurrencyType,
  members: GroupMemberType[],
  students: GroupStudentType[],
): void {
  const currencies = new Map(students.map(({ id, currency }) => [id, currency]));
  if (
    members.some(({ studentId, lessonPrice }) => lessonPrice === null && currencies.get(studentId) !== groupCurrency)
  ) {
    throw GroupErrors.personalPriceRequired();
  }
}

export function assertCanJoin(
  groupCurrency: CurrencyType,
  members: GroupMemberType[],
  students: GroupStudentType[],
): void {
  const active = new Set(students.filter(({ isArchived }) => !isArchived).map(({ id }) => id));
  if (members.some(({ studentId }) => !active.has(studentId))) {
    throw GroupErrors.studentNotFound();
  }
  assertPricesAreKnown(groupCurrency, members, students);
}

import type { GroupOptionDtoType } from "@workspace/contract/group/group-option.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { GroupHeaderType } from "#src/module/group/domain/group-details";

export type GroupDetailsRepositoryType = {
  find(id: string): Promise<GroupHeaderType | null>;
  listMembers(groupId: string): Promise<{ studentId: string; lessonPrice: number | null }[]>;
  listNames(ids: string[]): Promise<{ id: string; name: string }[]>;
  listGroupIds(studentId: string): Promise<string[]>;
  isMember(groupId: string, studentId: string): Promise<boolean>;
  listOptions(tutorId: string): Promise<GroupOptionDtoType[]>;
};

export type GroupStudentsPortType = {
  listOfTutor(
    tutorId: string,
    ids: string[],
  ): Promise<{ id: string; name: string; currency: CurrencyType; isArchived: boolean }[]>;
};

import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { GroupListItemType } from "@workspace/contract/group/group.schema";
import type { GroupMemberType, GroupType } from "#src/module/group/domain/group.entity";
import type { AppEventType } from "#src/shared/event/app.event";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type GroupQueryType = { id: string; tutorId: string };

export type GroupRepositoryType = {
  insert(group: GroupType): Promise<void>;
  findForUpdate(query: GroupQueryType): Promise<GroupType | null>;
  find(query: GroupQueryType): Promise<GroupType | null>;
  listByTutor(query: { tutorId: string; after?: KeysetType; limit: number }): Promise<GroupListItemType[]>;
  update(group: GroupType): Promise<void>;
  listMembers(groupId: string): Promise<GroupMemberType[]>;
  insertMembers(groupId: string, members: GroupMemberType[]): Promise<void>;
  updateMember(groupId: string, member: GroupMemberType): Promise<boolean>;
  deleteMember(groupId: string, studentId: string): Promise<boolean>;
};

export type GroupTransactionType = <T>(
  work: (tx: {
    groups: GroupRepositoryType;
    students: StudentPortType;
    publish: (event: AppEventType<"group.created" | "group.memberAdded" | "group.memberRemoved">) => Promise<void>;
  }) => Promise<T>,
) => Promise<T>;

export type StudentInfoType = { id: string; name: string; currency: CurrencyType; isArchived: boolean };

export type StudentPortType = {
  /** Leaves out the students of other tutors. */
  listOfTutor(tutorId: string, ids: string[]): Promise<StudentInfoType[]>;
};

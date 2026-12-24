import type { GroupMemberType, GroupType } from "#src/module/group/domain/group.entity";
import type { AppEventType } from "#src/shared/event/app.event";

export type GroupRepositoryType = {
  insert(group: GroupType): Promise<void>;
  findForUpdate(query: { id: string; tutorId: string }): Promise<GroupType | null>;
  update(group: GroupType): Promise<void>;
  listMembers(groupId: string): Promise<GroupMemberType[]>;
  insertMembers(groupId: string, members: GroupMemberType[]): Promise<void>;
  updateMember(groupId: string, member: GroupMemberType): Promise<boolean>;
  deleteMember(groupId: string, studentId: string): Promise<boolean>;
};

export type GroupTransactionType = <T>(
  work: (tx: {
    groups: GroupRepositoryType;
    publish: (event: AppEventType<"group.created" | "group.memberAdded" | "group.memberRemoved">) => Promise<void>;
  }) => Promise<T>,
) => Promise<T>;

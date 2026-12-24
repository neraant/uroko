import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { and, asc, eq } from "drizzle-orm";
import type { GroupRepositoryType, GroupTransactionType } from "#src/module/group/application/port/group.port";
import type { GroupMemberType, GroupType } from "#src/module/group/domain/group.entity";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { isUniqueViolation } from "#src/shared/database/query-error";
import type { AppEventNameType, AppEventType } from "#src/shared/event/app.event";

export class GroupDrizzleRepository implements GroupRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(group: GroupType): Promise<void> {
    await this.db.insert(groupTable).values(group);
  }

  async findForUpdate({ id, tutorId }: { id: string; tutorId: string }): Promise<GroupType | null> {
    const [group] = await this.db
      .select()
      .from(groupTable)
      .where(and(eq(groupTable.id, id), eq(groupTable.tutorId, tutorId)))
      .for("update");
    return group ? { ...group, currency: currencySchema.parse(group.currency) } : null;
  }

  async update({ id, name, subject, lessonPrice, currency }: GroupType): Promise<void> {
    await this.db.update(groupTable).set({ name, subject, lessonPrice, currency }).where(eq(groupTable.id, id));
  }

  async listMembers(groupId: string): Promise<GroupMemberType[]> {
    const { studentId, lessonPrice, createdAt } = groupMemberTable;
    return this.db
      .select({ studentId, lessonPrice })
      .from(groupMemberTable)
      .where(eq(groupMemberTable.groupId, groupId))
      .orderBy(asc(createdAt), asc(studentId));
  }

  async insertMembers(groupId: string, members: GroupMemberType[]): Promise<void> {
    if (members.length === 0) {
      return;
    }
    await this.db
      .insert(groupMemberTable)
      .values(members.map(({ studentId, lessonPrice }) => ({ groupId, studentId, lessonPrice })))
      .catch((err: unknown) => {
        throw isUniqueViolation(err, "group_member_group_id_student_id_pk") ? GroupErrors.memberExists() : err;
      });
  }

  async updateMember(groupId: string, { studentId, lessonPrice }: GroupMemberType): Promise<boolean> {
    const { rowCount } = await this.db
      .update(groupMemberTable)
      .set({ lessonPrice })
      .where(isMember(groupId, studentId));
    return rowCount === 1;
  }

  async deleteMember(groupId: string, studentId: string): Promise<boolean> {
    const { rowCount } = await this.db.delete(groupMemberTable).where(isMember(groupId, studentId));
    return rowCount === 1;
  }
}

const isMember = (groupId: string, studentId: string) =>
  and(eq(groupMemberTable.groupId, groupId), eq(groupMemberTable.studentId, studentId));

type PublishType = <TName extends AppEventNameType>(tx: TransactionType, event: AppEventType<TName>) => Promise<void>;

export const createGroupTransaction =
  (db: DatabaseType, publish: PublishType): GroupTransactionType =>
  (work) =>
    db.transaction((tx) => work({ groups: new GroupDrizzleRepository(tx), publish: (event) => publish(tx, event) }));

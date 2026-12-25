import type { GroupListItemType } from "@workspace/contract/group/group.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type {
  GroupQueryType,
  GroupRepositoryType,
  GroupTransactionType,
  StudentPortType,
} from "#src/module/group/application/port/group.port";
import type { GroupMemberType, GroupType } from "#src/module/group/domain/group.entity";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { isUniqueViolation } from "#src/shared/database/query-error";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";
import type { AppEventNameType, AppEventType } from "#src/shared/event/app.event";

export class GroupDrizzleRepository implements GroupRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(group: GroupType): Promise<void> {
    await this.db.insert(groupTable).values(group);
  }

  async find(query: GroupQueryType): Promise<GroupType | null> {
    const [group] = await this.selectGroup(query);
    return group ? toGroup(group) : null;
  }

  async findForUpdate(query: GroupQueryType): Promise<GroupType | null> {
    const [group] = await this.selectGroup(query).for("update");
    return group ? toGroup(group) : null;
  }

  async listByTutor({
    tutorId,
    after,
    limit,
  }: {
    tutorId: string;
    after?: KeysetType;
    limit: number;
  }): Promise<GroupListItemType[]> {
    const { id, name, subject, lessonPrice, currency, createdAt } = groupTable;
    const isAfter =
      after && sql`(${createdAt}, ${id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;
    const memberCount = this.db.$count(groupMemberTable, eq(groupMemberTable.groupId, id));
    const rows = await this.db
      .select({ id, name, subject, lessonPrice, currency, createdAt, memberCount })
      .from(groupTable)
      .where(and(eq(groupTable.tutorId, tutorId), isAfter))
      .orderBy(desc(createdAt), desc(id))
      .limit(limit);
    return rows.map((row) => ({ ...row, currency: currencySchema.parse(row.currency) }));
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

  private selectGroup({ id, tutorId }: GroupQueryType) {
    return this.db
      .select()
      .from(groupTable)
      .where(and(eq(groupTable.id, id), eq(groupTable.tutorId, tutorId)));
  }
}

const toGroup = (row: typeof groupTable.$inferSelect): GroupType => ({
  ...row,
  currency: currencySchema.parse(row.currency),
});

const isMember = (groupId: string, studentId: string) =>
  and(eq(groupMemberTable.groupId, groupId), eq(groupMemberTable.studentId, studentId));

export type PublishType = <TName extends AppEventNameType>(
  tx: TransactionType,
  event: AppEventType<TName>,
) => Promise<void>;

type GroupTransactionDepsType = {
  db: DatabaseType;
  publish: PublishType;
  bindStudents: (tx: TransactionType) => StudentPortType;
};

export const createGroupTransaction =
  ({ db, publish, bindStudents }: GroupTransactionDepsType): GroupTransactionType =>
  (work) =>
    db.transaction((tx) =>
      work({
        groups: new GroupDrizzleRepository(tx),
        students: bindStudents(tx),
        publish: (event) => publish(tx, event),
      }),
    );

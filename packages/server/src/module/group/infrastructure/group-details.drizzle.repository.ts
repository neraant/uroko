import type { GroupOptionDtoType } from "@workspace/contract/group/group-option.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { GroupDetailsRepositoryType } from "#src/module/group/application/port/group-details.port";
import type { GroupHeaderType } from "#src/module/group/domain/group-details";

export class GroupDetailsDrizzleRepository implements GroupDetailsRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async find(groupId: string): Promise<GroupHeaderType | null> {
    const { id, tutorId, name, lessonPrice, currency } = groupTable;
    const [group] = await this.db
      .select({ id, tutorId, name, lessonPrice, currency })
      .from(groupTable)
      .where(eq(id, groupId));
    return group ? { ...group, currency: currencySchema.parse(group.currency) } : null;
  }

  async listMembers(groupId: string): Promise<{ studentId: string; lessonPrice: number | null }[]> {
    const { studentId, lessonPrice } = groupMemberTable;
    return this.db
      .select({ studentId, lessonPrice })
      .from(groupMemberTable)
      .where(eq(groupMemberTable.groupId, groupId));
  }

  async listNames(ids: string[]): Promise<{ id: string; name: string }[]> {
    const { id, name } = groupTable;
    return this.db.select({ id, name }).from(groupTable).where(inArray(id, ids));
  }

  async listGroupIds(studentId: string): Promise<string[]> {
    const rows = await this.db
      .select({ groupId: groupMemberTable.groupId })
      .from(groupMemberTable)
      .where(eq(groupMemberTable.studentId, studentId));
    return rows.map(({ groupId }) => groupId);
  }

  async isMember(groupId: string, studentId: string): Promise<boolean> {
    const rows = await this.db
      .select({ studentId: groupMemberTable.studentId })
      .from(groupMemberTable)
      .where(and(eq(groupMemberTable.groupId, groupId), eq(groupMemberTable.studentId, studentId)));
    return rows.length > 0;
  }

  async listOptions(tutorId: string): Promise<GroupOptionDtoType[]> {
    const { id, name, lessonPrice, currency } = groupTable;
    const members = this.db
      .select({ studentIds: sql<string[]>`coalesce(array_agg(${groupMemberTable.studentId}), '{}')` })
      .from(groupMemberTable)
      .where(eq(groupMemberTable.groupId, id));
    const rows = await this.db
      .select({ id, name, lessonPrice, currency, studentIds: sql<string[]>`(${members})` })
      .from(groupTable)
      .where(eq(groupTable.tutorId, tutorId))
      .orderBy(asc(name), asc(id));
    return rows.map((row) => ({ ...row, currency: currencySchema.parse(row.currency) }));
  }
}

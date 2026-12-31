import { HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import type { DbClientType } from "@workspace/database/client";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { and, asc, eq, gt, inArray, isNotNull, lte, min, type SQL } from "drizzle-orm";
import type {
  DueRangeType,
  HomeworkDeadlineRepositoryType,
  UnsubmittedWorkType,
} from "#src/module/homework/application/port/homework.port";

const { id, title, tutorId, dueAt, assignedAt } = homeworkTable;
const { homeworkId, studentId, status, createdAt } = homeworkWorkTable;

const isUnsubmitted = and(
  isNotNull(assignedAt),
  inArray(status, [HomeworkWorkStatus.Assigned, HomeworkWorkStatus.NeedsChanges]),
);
const isDueIn = ({ after, until }: DueRangeType) => and(isUnsubmitted, gt(dueAt, after), lte(dueAt, until));

export class HomeworkDeadlineDrizzleRepository implements HomeworkDeadlineRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listUnsubmitted(range: DueRangeType): Promise<UnsubmittedWorkType[]> {
    return this.list(isDueIn(range));
  }

  async findUnsubmitted(work: { homeworkId: string; studentId: string }): Promise<UnsubmittedWorkType | null> {
    const [found] = await this.list(and(isUnsubmitted, eq(homeworkId, work.homeworkId), eq(studentId, work.studentId)));
    return found ?? null;
  }

  async findNextDueAt(range: DueRangeType): Promise<Date | null> {
    const [row] = await this.db
      .select({ dueAt: min(dueAt) })
      .from(homeworkTable)
      .innerJoin(homeworkWorkTable, eq(homeworkId, id))
      .where(isDueIn(range));
    return row?.dueAt ?? null;
  }

  private async list(filter: SQL | undefined): Promise<UnsubmittedWorkType[]> {
    const rows = await this.db
      .select({ homeworkId: id, title, tutorId, studentId, dueAt, assignedAt, createdAt })
      .from(homeworkTable)
      .innerJoin(homeworkWorkTable, eq(homeworkId, id))
      .where(filter)
      .orderBy(asc(dueAt), asc(id), asc(studentId));
    return rows.flatMap(({ dueAt: due, assignedAt: assigned, createdAt: added, ...work }) =>
      due && assigned ? [{ ...work, dueAt: due, givenAt: added > assigned ? added : assigned }] : [],
    );
  }
}

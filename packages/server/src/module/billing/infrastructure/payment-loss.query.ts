import type { DatabaseType } from "@workspace/database/client";
import { paymentTable } from "@workspace/database/schema/billing.schema";
import { and, inArray, isNull } from "drizzle-orm";

export const countPaymentsOfStudents = (db: DatabaseType, studentIds: string[]): Promise<number> =>
  db.$count(paymentTable, and(inArray(paymentTable.studentId, studentIds), isNull(paymentTable.deletedAt)));

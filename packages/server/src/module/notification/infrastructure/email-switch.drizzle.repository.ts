import type { EmailSwitchType } from "@workspace/contract/notification/notification-center.schema";
import type { DbClientType } from "@workspace/database/client";
import { notificationPreferenceTable } from "@workspace/database/schema/notification.schema";
import { and, eq } from "drizzle-orm";
import type { EmailSwitchRepositoryType } from "#src/module/notification/application/port/notification.port";

const { userId: userIdColumn, type: typeColumn, isEmailEnabled } = notificationPreferenceTable;

export class EmailSwitchDrizzleRepository implements EmailSwitchRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listDisabled(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ type: typeColumn })
      .from(notificationPreferenceTable)
      .where(and(eq(userIdColumn, userId), eq(isEmailEnabled, false)));
    return rows.map(({ type }) => type);
  }

  async save(userId: string, type: EmailSwitchType, isEnabled: boolean): Promise<void> {
    await this.db
      .insert(notificationPreferenceTable)
      .values({ userId, type, isEmailEnabled: isEnabled })
      .onConflictDoUpdate({ target: [userIdColumn, typeColumn], set: { isEmailEnabled: isEnabled } });
  }
}

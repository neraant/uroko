import { createHmac, randomUUID } from "node:crypto";
import type { DatabaseType } from "@workspace/database/client";
import { rateLimitTable } from "@workspace/database/schema/auth.schema";
import { eq, sql } from "drizzle-orm";

type AttemptRuleType = { max: number; windowMs: number };
type AttemptResultType = { isAllowed: true } | { isAllowed: false; retryAfterSeconds: number };

export class AttemptLimiter {
  constructor(
    private readonly db: DatabaseType,
    private readonly secret: string,
  ) {}

  hashEmail(email: string): string {
    return createHmac("sha256", this.secret).update(email.trim().toLowerCase()).digest("hex");
  }

  async consume(key: string, { max, windowMs }: AttemptRuleType): Promise<AttemptResultType> {
    const now = Date.now();
    const isOver = sql`${rateLimitTable.lastRequest} <= ${now}`;
    // Better Auth deletes rows of this table by an old `last_request`, so it holds the end of the window here.
    const [row] = await this.db
      .insert(rateLimitTable)
      .values({ id: randomUUID(), key, count: 1, lastRequest: now + windowMs })
      .onConflictDoUpdate({
        target: rateLimitTable.key,
        set: {
          count: sql`CASE WHEN ${isOver} THEN 1 ELSE ${rateLimitTable.count} + 1 END`,
          lastRequest: sql`CASE WHEN ${isOver} THEN excluded.last_request ELSE ${rateLimitTable.lastRequest} END`,
        },
      })
      .returning({ count: rateLimitTable.count, windowEnd: rateLimitTable.lastRequest });

    return row && row.count > max
      ? { isAllowed: false, retryAfterSeconds: Math.max(1, Math.ceil((row.windowEnd - now) / 1000)) }
      : { isAllowed: true };
  }

  async giveBack(key: string): Promise<void> {
    await this.db
      .update(rateLimitTable)
      .set({ count: sql`GREATEST(${rateLimitTable.count} - 1, 0)` })
      .where(eq(rateLimitTable.key, key));
  }

  async reset(key: string): Promise<void> {
    await this.db.delete(rateLimitTable).where(eq(rateLimitTable.key, key));
  }
}

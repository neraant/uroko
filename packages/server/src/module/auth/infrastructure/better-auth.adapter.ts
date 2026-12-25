import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { DatabaseType } from "@workspace/database/client";
import {
  accountTable,
  rateLimitTable,
  sessionTable,
  userTable,
  verificationTable,
} from "@workspace/database/schema/auth.schema";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { and, eq, isNull, lte, ne, or } from "drizzle-orm";
import { z } from "zod";
import type { LoggerType } from "#src/shared/log/app.logger";

export type BetterAuthAdapterDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  config: { secret: string; baseUrl: string; trustedOrigins: string[]; rateLimit: boolean };
};

const LAST_SEEN_STEP_MS = 60 * 60 * 1000;

const userRoleSchema = z.enum(UserRole);

function createBetterAuth({ db, logger, config }: BetterAuthAdapterDepsType) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseUrl,
    trustedOrigins: config.trustedOrigins,
    rateLimit: { storage: "database", ...(config.rateLimit ? {} : { enabled: false }) },
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: userTable,
        session: sessionTable,
        account: accountTable,
        verification: verificationTable,
        rateLimit: rateLimitTable,
      },
      transaction: true,
    }),
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        role: { type: "string", required: true, defaultValue: UserRole.Tutor, input: false },
        lastSeenAt: { type: "date", required: false, input: false },
      },
    },
    // Otherwise Better Auth prints the original error, with query parameters, to the console.
    onAPIError: { throw: true },
    logger: {
      // Better Auth can pass an error as the message, and pino would print all its fields.
      log: (level, message: unknown, ...args: unknown[]) =>
        logger[level](
          { err: [message, ...args].find((arg) => arg instanceof Error) },
          typeof message === "string" ? message : "auth error",
        ),
    },
    plugins: [nextCookies()],
  });
}

export class BetterAuthAdapter {
  private readonly auth: ReturnType<typeof createBetterAuth>;
  private readonly db: DatabaseType;
  private readonly logger: LoggerType;

  constructor(deps: BetterAuthAdapterDepsType) {
    this.auth = createBetterAuth(deps);
    this.db = deps.db;
    this.logger = deps.logger;
  }

  async getActor(headers: Headers, { refresh = true } = {}): Promise<ActorType | null> {
    try {
      const session = await this.auth.api.getSession({ headers, query: { disableRefresh: !refresh } });
      if (!session) {
        return null;
      }
      const { id, email, name, role, lastSeenAt } = session.user;
      const stepStart = new Date(Date.now() - LAST_SEEN_STEP_MS);
      if (!lastSeenAt || lastSeenAt <= stepStart) {
        await this.db
          .update(userTable)
          .set({ lastSeenAt: new Date() })
          .where(and(eq(userTable.id, id), or(isNull(userTable.lastSeenAt), lte(userTable.lastSeenAt, stepStart))));
      }
      return { userId: id, email, name, role: userRoleSchema.parse(role) };
    } catch (err) {
      // The original error contains the session token, and Next.js logs what pages throw.
      this.logger.error({ err }, "session lookup failed");
      throw new Error("Session lookup failed");
    }
  }

  async findWorkspace(userId: string): Promise<WorkspaceType | null> {
    const [workspace] = await this.db
      .select({ userId: userTable.id, name: userTable.name, role: userTable.role })
      .from(userTable)
      .where(and(eq(userTable.id, userId), ne(userTable.role, UserRole.Admin)));
    return workspace ?? null;
  }

  async findUser(userId: string): Promise<{ name: string; email: string } | null> {
    const [user] = await this.db
      .select({ name: userTable.name, email: userTable.email })
      .from(userTable)
      .where(eq(userTable.id, userId));
    return user ?? null;
  }

  async handleRequest(request: Request): Promise<Response> {
    try {
      return await this.auth.handler(request);
    } catch (err) {
      this.logger.error({ err }, "auth request failed");
      return Response.json({ code: "INTERNAL_SERVER_ERROR", message: "Internal server error" }, { status: 500 });
    }
  }
}

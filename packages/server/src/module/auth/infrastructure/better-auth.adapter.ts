import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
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
import { z } from "zod";
import type { LoggerType } from "#src/shared/log/app.logger";

export type BetterAuthAdapterDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  config: { secret: string; baseUrl: string; trustedOrigins: string[]; rateLimit: boolean };
};

const userRoleSchema = z.enum(UserRole).catch(UserRole.User);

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
        role: { type: "string", required: true, defaultValue: UserRole.User, input: false },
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
  private readonly logger: LoggerType;

  constructor(deps: BetterAuthAdapterDepsType) {
    this.auth = createBetterAuth(deps);
    this.logger = deps.logger;
  }

  async getActor(headers: Headers, { refresh = true } = {}): Promise<ActorType | null> {
    try {
      const session = await this.auth.api.getSession({ headers, query: { disableRefresh: !refresh } });
      if (!session) {
        return null;
      }
      const { id, email, name, role } = session.user;
      return { userId: id, email, name, role: userRoleSchema.parse(role) };
    } catch (err) {
      // The original error contains the session token, and Next.js logs what pages throw.
      this.logger.error({ err }, "session lookup failed");
      throw new Error("Session lookup failed");
    }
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

import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { AuthErrorCode } from "@workspace/contract/auth/auth.error-code";
import {
  createConfirmedPath,
  createGoogleFailurePath,
  GOOGLE_PROVIDER,
  RETURN_PATH_PARAM,
  SIGN_IN_PATH,
  toReturnPath,
  withReturnPath,
} from "@workspace/contract/auth/auth.return-path";
import { type ActorType, UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import { detectLocale, LOCALE_COOKIE, toLocale } from "@workspace/contract/shared/locale.detect";
import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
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
import { APIError, createAuthMiddleware, getOAuthState } from "better-auth/api";
import { parseCookies } from "better-auth/cookies";
import { nextCookies } from "better-auth/next-js";
import { and, eq, gt, inArray, isNull, lte, ne, or } from "drizzle-orm";
import { z } from "zod";
import { AttemptLimiter } from "#src/module/auth/infrastructure/attempt.limiter";
import { createGooglePlugin } from "#src/module/auth/infrastructure/google.provider";
import { SignInGuard } from "#src/module/auth/infrastructure/sign-in.guard";
import { AppError } from "#src/shared/error/app.error";
import type { LoggerType } from "#src/shared/log/app.logger";
import { announceAccessChange } from "#src/shared/realtime/channel.access";
import type { EmailContentType, EmailPortType } from "#src/shared/service/email/email.port";
import { createAccountExistsEmail } from "#src/shared/service/email/template/account-exists.template";
import { createConfirmEmail } from "#src/shared/service/email/template/confirm-email.template";
import { createResetPasswordEmail } from "#src/shared/service/email/template/reset-password.template";
import type { GooglePortType } from "#src/shared/service/google/google.port";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export type BetterAuthAdapterDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: {
    email: EmailPortType;
    realtime: Pick<RealtimePortType, "publish">;
    google: Pick<GooglePortType, "createAuthorizationUrl" | "exchangeCode">;
  };
  config: { secret: string; baseUrl: string; trustedOrigins: string[]; rateLimit: boolean };
  getInvitedRole: (path: string) => Promise<UserRoleType | null>;
};

type DeferType = (task: Promise<void>) => void;

type StudentSignUpType = { name: string; email: string; password: string; returnPath: string };

type RequestStateType = {
  returnPath?: string;
  locale: LocaleType;
  defer?: DeferType;
  newUserRole?: UserRoleType;
  isRepeatedSignUp?: boolean;
  passwordResetEmail?: string;
  endedSessionUserIds?: Set<string>;
};

type EmailKindType = "confirm" | "reset-password" | "account-exists";

type AuthEventsType = {
  sendConfirmEmail: (message: { email: string; url: string }) => Promise<void>;
  sendResetPasswordEmail: (message: { email: string; url: string }) => Promise<void>;
  repeatSignUp: (email: string) => Promise<void>;
  completePasswordReset: (user: { id: string; email: string }) => Promise<void>;
  endSession: (userId: string) => Promise<void>;
  claimEmail: (email: string) => Promise<void>;
  isAdmin: (userId: string) => Promise<boolean>;
  getNewUserRole: () => Promise<UserRoleType>;
};

const LAST_SEEN_STEP_MS = 60 * 60 * 1000;
const RESET_LINK_SECONDS = 60 * 60;
const CONFIRM_LINK_SECONDS = 24 * 60 * 60;
const EMAIL_RULE = { max: 5, windowMs: 60 * 60 * 1000 };
const INVITED_SIGN_UP_RULE = { max: 30, windowMs: 60 * 60 * 1000 };
const RESET_PASSWORD_PATH = "/reset-password";

const userRoleSchema = z.enum(UserRole);
const signInBodySchema = z.object({ email: z.string() });

const requestState = new AsyncLocalStorage<RequestStateType>();

function createBetterAuth(
  { db, logger, config, services }: BetterAuthAdapterDepsType,
  signInGuard: SignInGuard,
  events: AuthEventsType,
) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseUrl,
    trustedOrigins: config.trustedOrigins,
    disabledPaths: ["/update-user", "/link-social", "/unlink-account"],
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
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: RESET_LINK_SECONDS,
      sendResetPassword: ({ user, url }) =>
        events.sendResetPasswordEmail({
          email: user.email,
          url: setCallbackPath(url, (returnPath) => withReturnPath(RESET_PASSWORD_PATH, returnPath)),
        }),
      onExistingUserSignUp: ({ user }) => events.repeatSignUp(user.email),
      onPasswordReset: ({ user }) => events.completePasswordReset(user),
    },
    emailVerification: {
      sendOnSignUp: true,
      // Someone else may have signed up with this address. Signing in with the password reveals it, an open session would not.
      autoSignInAfterVerification: false,
      expiresIn: CONFIRM_LINK_SECONDS,
      sendVerificationEmail: ({ user, url }) =>
        events.sendConfirmEmail({ email: user.email, url: setCallbackPath(url, createConfirmedPath) }),
    },
    verification: { storeIdentifier: "hashed" },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: { ...user, role: await events.getNewUserRole() } }),
        },
      },
      session: {
        delete: {
          after: (session) => events.endSession(session.userId),
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body = signInBodySchema.safeParse(ctx.body);
        if (config.rateLimit && ctx.path === "/sign-in/email" && body.success) {
          await signInGuard.checkAttempt(ctx, body.data.email);
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        const email = ctx.context.newSession?.user.email ?? requestState.getStore()?.passwordResetEmail;
        if (email) {
          await signInGuard.trustDevice(ctx, email);
        }
      }),
    },
    user: {
      validateUserInfo: async ({ user, source }) => {
        if (source.oauth?.providerId !== GOOGLE_PROVIDER) {
          return;
        }
        if (!user.emailVerified) {
          return { error: AuthErrorCode.GoogleEmailNotVerified };
        }
        return user.id && (await events.isAdmin(user.id)) ? { error: AuthErrorCode.GoogleNotForAdmin } : undefined;
      },
      additionalFields: {
        role: { type: "string", required: true, defaultValue: UserRole.Tutor, input: false },
        lastSeenAt: { type: "date", required: false, input: false },
      },
    },
    // Otherwise Better Auth prints the original error, with query parameters, to the console.
    onAPIError: { throw: true, errorURL: `${config.baseUrl}${createGoogleFailurePath(SIGN_IN_PATH, null)}` },
    logger: {
      // Better Auth can pass an error as the message, and pino would print all its fields.
      log: (level, message: unknown, ...args: unknown[]) =>
        logger[level](
          { err: [message, ...args].find((arg) => arg instanceof Error) },
          typeof message === "string" ? message : "auth error",
        ),
    },
    plugins: [createGooglePlugin({ google: services.google, claimEmail: events.claimEmail }), nextCookies()],
  });
}

export class BetterAuthAdapter {
  private readonly auth: ReturnType<typeof createBetterAuth>;
  private readonly db: DatabaseType;
  private readonly logger: LoggerType;
  private readonly email: EmailPortType;
  private readonly realtime: BetterAuthAdapterDepsType["services"]["realtime"];
  private readonly limiter: AttemptLimiter;
  private readonly isRateLimited: boolean;
  private readonly getInvitedRole: BetterAuthAdapterDepsType["getInvitedRole"];

  constructor(deps: BetterAuthAdapterDepsType) {
    this.db = deps.db;
    this.logger = deps.logger;
    this.email = deps.services.email;
    this.realtime = deps.services.realtime;
    this.limiter = new AttemptLimiter(deps.db, deps.config.secret);
    this.isRateLimited = deps.config.rateLimit;
    this.getInvitedRole = deps.getInvitedRole;
    this.auth = createBetterAuth(deps, new SignInGuard(this.limiter), {
      sendConfirmEmail: ({ email, url }) =>
        this.sendEmail("confirm", email, createConfirmEmail({ locale: this.getLocale(), url })),
      sendResetPasswordEmail: ({ email, url }) =>
        requestState.getStore()?.isRepeatedSignUp
          ? this.sendEmail("account-exists", email, createAccountExistsEmail({ locale: this.getLocale(), url }))
          : this.sendEmail("reset-password", email, createResetPasswordEmail({ locale: this.getLocale(), url })),
      repeatSignUp: (email) => this.repeatSignUp(email),
      completePasswordReset: (user) => this.completePasswordReset(user),
      endSession: (userId) => this.endSession(userId),
      claimEmail: (email) => this.claimEmail(email),
      isAdmin: (userId) => this.isAdmin(userId),
      getNewUserRole: () => this.getNewUserRole(),
    });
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

  async findUsers(userIds: string[]): Promise<WorkspaceType[]> {
    if (userIds.length === 0) {
      return [];
    }
    return this.db
      .select({ userId: userTable.id, name: userTable.name, role: userTable.role })
      .from(userTable)
      .where(inArray(userTable.id, userIds));
  }

  async isBlocked(userId: string): Promise<boolean> {
    const isActive = or(isNull(userTable.banExpires), gt(userTable.banExpires, new Date()));
    return (await this.db.$count(userTable, and(eq(userTable.id, userId), userTable.banned, isActive))) > 0;
  }

  async findUser(userId: string): Promise<{ name: string; email: string } | null> {
    const [user] = await this.db
      .select({ name: userTable.name, email: userTable.email })
      .from(userTable)
      .where(eq(userTable.id, userId));
    return user ?? null;
  }

  /** The role is never taken from a request: the caller checks that the visitor was invited. */
  async signUpStudent(
    { returnPath, ...body }: StudentSignUpType,
    tutorId: string,
    headers: Headers,
  ): Promise<{ isAllowed: boolean }> {
    if (this.isRateLimited) {
      const { isAllowed } = await this.limiter.consume(`invited-sign-up:${tutorId}`, INVITED_SIGN_UP_RULE);
      if (!isAllowed) {
        return { isAllowed };
      }
    }
    await requestState.run({ locale: readLocale(headers), newUserRole: UserRole.Student, returnPath }, () =>
      this.auth.api.signUpEmail({ body: { ...body, callbackURL: createConfirmedPath(returnPath) } }),
    );
    return { isAllowed: true };
  }

  /** `defer` finishes the sending after the response, so its duration does not reveal that the account exists. */
  async handleRequest(request: Request, { defer }: { defer?: DeferType } = {}): Promise<Response> {
    const endedSessionUserIds = new Set<string>();
    const state = { locale: readLocale(request.headers), defer, endedSessionUserIds };
    try {
      return await requestState.run(state, () => this.auth.handler(request));
    } catch (err) {
      this.logger.error({ err }, "auth request failed");
      return Response.json({ code: "INTERNAL_SERVER_ERROR", message: "Internal server error" }, { status: 500 });
    } finally {
      await Promise.all([...endedSessionUserIds].map((userId) => announceAccessChange(this.realtime, userId)));
    }
  }

  /** One request can end many sessions of a user, one announcement is enough for all of them. */
  private async endSession(userId: string): Promise<void> {
    const endedSessionUserIds = requestState.getStore()?.endedSessionUserIds;
    if (endedSessionUserIds) {
      endedSessionUserIds.add(userId);
      return;
    }
    await announceAccessChange(this.realtime, userId);
  }

  private getLocale(): LocaleType {
    return requestState.getStore()?.locale ?? Locale.En;
  }

  private async repeatSignUp(email: string): Promise<void> {
    const state = requestState.getStore();
    const redirectTo = withReturnPath(RESET_PASSWORD_PATH, state?.returnPath);
    await requestState.run({ locale: this.getLocale(), ...state, isRepeatedSignUp: true }, () =>
      this.auth.api.requestPasswordReset({ body: { email, redirectTo } }),
    );
  }

  private async completePasswordReset({ id, email }: { id: string; email: string }): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(verificationTable).where(eq(verificationTable.value, id));
      const openedLinkFromMailbox = { emailVerified: true };
      await tx.update(userTable).set(openedLinkFromMailbox).where(eq(userTable.id, id));
    });
    await this.limiter.reset(this.getEmailKey("reset-password", email));
    await this.limiter.reset(this.getEmailKey("account-exists", email));
    const state = requestState.getStore();
    if (state) {
      state.passwordResetEmail = email;
    }
  }

  /** Google proved who owns the address. An account that was never confirmed may be a stranger's, with their password. */
  private async claimEmail(email: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [unconfirmed] = await tx
        .delete(userTable)
        .where(and(eq(userTable.email, email), eq(userTable.emailVerified, false)))
        .returning({ id: userTable.id });
      if (unconfirmed) {
        await tx.delete(verificationTable).where(eq(verificationTable.value, unconfirmed.id));
      }
    });
  }

  private async isAdmin(userId: string): Promise<boolean> {
    const [user] = await this.db.select({ role: userTable.role }).from(userTable).where(eq(userTable.id, userId));
    return user?.role === UserRole.Admin;
  }

  private async getNewUserRole(): Promise<UserRoleType> {
    const role = requestState.getStore()?.newUserRole;
    if (role) {
      return role;
    }
    const returnPath = toReturnPath((await getOAuthState())?.callbackURL);
    try {
      return (returnPath && (await this.getInvitedRole(returnPath))) || UserRole.Tutor;
    } catch (err) {
      throw err instanceof AppError ? new APIError("FORBIDDEN", { code: err.code, message: err.message }) : err;
    }
  }

  private async sendEmail(kind: EmailKindType, email: string, content: EmailContentType): Promise<void> {
    const task = this.sendLimitedEmail(kind, email, content).catch((err: unknown) => {
      this.logger.error({ err, kind }, "auth email was not sent");
    });
    const defer = requestState.getStore()?.defer;
    if (defer) {
      defer(task);
      return;
    }
    await task;
  }

  private async sendLimitedEmail(kind: EmailKindType, email: string, content: EmailContentType): Promise<void> {
    const key = this.getEmailKey(kind, email);
    if (this.isRateLimited && !(await this.limiter.consume(key, EMAIL_RULE)).isAllowed) {
      this.logger.warn({ kind }, "auth email skipped, too many for one address");
      return;
    }
    try {
      await this.email.send({ ...content, to: { email }, idempotencyKey: randomUUID() });
    } catch (err) {
      await this.limiter.giveBack(key);
      throw err;
    }
  }

  private getEmailKey(kind: EmailKindType, email: string): string {
    return `email:${kind}:${this.limiter.hashEmail(email)}`;
  }
}

// Anyone can ask for a link to someone else's address, so only the return address is taken from the request.
function setCallbackPath(link: string, createPath: (returnPath: string | null) => string): string {
  const url = new URL(link);
  const requested = new URL(url.searchParams.get("callbackURL") ?? "", url.origin);
  url.searchParams.set("callbackURL", createPath(toReturnPath(requested.searchParams.get(RETURN_PATH_PARAM))));
  return url.toString();
}

function readLocale(headers: Headers): LocaleType {
  const cookie = parseCookies(headers.get("cookie") ?? "").get(LOCALE_COOKIE);
  return toLocale(cookie) ?? detectLocale(headers.get("accept-language"));
}

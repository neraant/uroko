import { randomUUID } from "node:crypto";
import { os } from "@orpc/server";
import { UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import { type ScopeType, WORKSPACE_HEADER } from "@workspace/contract/shared/scope.schema";
import { AppError, ForbiddenError } from "#src/shared/error/app.error";
import type { LoggerType } from "#src/shared/log/app.logger";
import { toOrpcError } from "#src/shared/orpc/orpc.error";
import type { OpenScopeType } from "#src/shared/orpc/scope";

export type RequestContextType = {
  headers: Headers;
  logger: LoggerType;
  openScope: OpenScopeType;
};

const base = os.$context<RequestContextType>();

export const requestContextMiddleware = base.middleware(async ({ context, next, path }) => {
  const requestId = context.headers.get("x-request-id") ?? randomUUID();
  const logger = context.logger.child({ requestId, procedure: path.join(".") });
  const startedAt = Date.now();

  try {
    const result = await next({ context: { logger } });
    logger.info({ durationMs: Date.now() - startedAt }, "request completed");
    return result;
  } catch (err) {
    const orpcError = toOrpcError(err);
    const bindings = {
      durationMs: Date.now() - startedAt,
      status: orpcError.status,
      code: orpcError.code,
      domainCode: err instanceof AppError ? err.code : undefined,
    };

    if (orpcError.status >= 500) {
      logger.error({ ...bindings, err }, "request failed");
    } else {
      logger.warn(bindings, orpcError.message);
    }
    throw orpcError;
  }
});

function findTargetId(input: unknown): string | null {
  const fields: [string, unknown][] = Object.entries(input ?? {});
  const ids = fields.flatMap(([key, value]) =>
    (key === "id" || key.endsWith("Id")) && typeof value === "string" ? [{ key, value }] : [],
  );
  return (ids.find(({ key }) => key === "id") ?? ids[0])?.value ?? null;
}

export const authedMiddleware = base.middleware(async ({ context, next, path, procedure }, input: unknown) => {
  const { inputSchema, route } = procedure["~orpc"];
  const scope = await context.openScope({
    headers: context.headers,
    workspaceId: context.headers.get(WORKSPACE_HEADER),
    readCall: async () => {
      const parsed = await inputSchema?.["~standard"].validate(input);
      return {
        procedure: path.join("."),
        access: route.method === "GET" ? "read" : "change",
        targetId: parsed?.issues ? null : findTargetId(parsed?.value),
      };
    },
  });
  const { actor, workspace } = scope;
  const logger = context.logger.child({ userId: actor.userId, workspaceId: workspace.userId });
  return next({ context: { scope, logger } });
});

const scoped = os.$context<RequestContextType & { scope: ScopeType }>();

export const requireWorkspaceRole = (...roles: UserRoleType[]) =>
  scoped.middleware(({ context, next }) => {
    if (!roles.includes(context.scope.workspace.role)) {
      throw new ForbiddenError("ROLE_FORBIDDEN", "This is not available for the role");
    }
    return next();
  });

export const adminMiddleware = scoped.middleware(({ context, next }) => {
  if (context.scope.actor.role !== UserRole.Admin) {
    throw new ForbiddenError("ROLE_FORBIDDEN", "This is not available for the role");
  }
  return next();
});

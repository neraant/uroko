import { randomUUID } from "node:crypto";
import { os } from "@orpc/server";
import type { ActorType } from "@workspace/contract/auth/auth.schema";
import { AppError, UnauthorizedError } from "#src/shared/error/app.error";
import type { LoggerType } from "#src/shared/log/app.logger";
import { toOrpcError } from "#src/shared/orpc/orpc.error";

export type RequestContextType = {
  headers: Headers;
  logger: LoggerType;
  getActor: (headers: Headers) => Promise<ActorType | null>;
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

export const authedMiddleware = base.middleware(async ({ context, next }) => {
  const actor = await context.getActor(context.headers);
  if (!actor) {
    throw new UnauthorizedError("AUTH_REQUIRED", "Authentication required");
  }
  return next({ context: { actor, logger: context.logger.child({ userId: actor.userId }) } });
});

import { ORPCError } from "@orpc/server";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  UnavailableError,
  ValidationError,
} from "#src/shared/error/app.error";

const ORPC_CODES = [
  [UnauthorizedError, "UNAUTHORIZED"],
  [ForbiddenError, "FORBIDDEN"],
  [NotFoundError, "NOT_FOUND"],
  [ConflictError, "CONFLICT"],
  [ValidationError, "UNPROCESSABLE_CONTENT"],
  [UnavailableError, "SERVICE_UNAVAILABLE"],
] as const;

export function toOrpcError(err: unknown): ORPCError<string, unknown> {
  if (err instanceof ORPCError) {
    return err as ORPCError<string, unknown>;
  }

  for (const [ErrorClass, code] of ORPC_CODES) {
    if (err instanceof ErrorClass) {
      return new ORPCError(code, { message: err.message, data: { code: err.code } });
    }
  }

  return new ORPCError("INTERNAL_SERVER_ERROR", { message: "Internal server error" });
}

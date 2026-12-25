import { oc as base } from "@orpc/contract";
import { z } from "zod";

const domainError = { data: z.object({ code: z.string() }) };

export const oc = base.errors({
  UNAUTHORIZED: domainError,
  FORBIDDEN: domainError,
  NOT_FOUND: domainError,
  CONFLICT: domainError,
  UNPROCESSABLE_CONTENT: domainError,
  SERVICE_UNAVAILABLE: domainError,
});

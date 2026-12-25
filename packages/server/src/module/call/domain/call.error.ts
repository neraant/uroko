import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { ConflictError, NotFoundError, UnavailableError } from "#src/shared/error/app.error";

export const CallErrors = {
  notFound: () => new NotFoundError(CallErrorCode.NotFound, "Call not found"),
  notOpen: () => new ConflictError(CallErrorCode.NotOpen, "The call cannot be joined now"),
  videoUnavailable: (cause: unknown) =>
    new UnavailableError(CallErrorCode.VideoUnavailable, "The video service is unavailable", { cause }),
};

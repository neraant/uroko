import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnavailableError,
  ValidationError,
} from "#src/shared/error/app.error";

export const CallErrors = {
  notFound: () => new NotFoundError(CallErrorCode.NotFound, "Call not found"),
  notModerator: () => new ForbiddenError(CallErrorCode.NotModerator, "Only the tutor and an admin moderate the call"),
  notStudent: () => new ForbiddenError(CallErrorCode.NotStudent, "Only a student raises a hand"),
  participantNotFound: () => new NotFoundError(CallErrorCode.ParticipantNotFound, "The lesson has no such student"),
  notOpen: () => new ConflictError(CallErrorCode.NotOpen, "The call cannot be joined now"),
  materialNotViewable: () =>
    new ValidationError(CallErrorCode.MaterialNotViewable, "This type of file does not open in the call"),
  videoUnavailable: (cause: unknown) =>
    new UnavailableError(CallErrorCode.VideoUnavailable, "The video service is unavailable", { cause }),
};

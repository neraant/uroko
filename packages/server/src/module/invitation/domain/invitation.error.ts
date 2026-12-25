import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";
import { ConflictError, ForbiddenError, NotFoundError } from "#src/shared/error/app.error";

export const InvitationErrors = {
  notFound: () => new NotFoundError(InvitationErrorCode.NotFound, "Invitation not found"),
  studentNotFound: () => new NotFoundError(InvitationErrorCode.StudentNotFound, "Student not found"),
  expired: () => new ConflictError(InvitationErrorCode.Expired, "The invitation has expired"),
  closed: () => new ConflictError(InvitationErrorCode.Closed, "The invitation was already used or cancelled"),
  tooManyEmails: () => new ConflictError(InvitationErrorCode.TooManyEmails, "Too many invitation emails in one day"),
  alreadyConnected: () => new ConflictError(InvitationErrorCode.AlreadyConnected, "The student is already connected"),
  anotherCard: () => new ConflictError(InvitationErrorCode.AnotherCard, "This account already studies with the tutor"),
  tooManySignUps: () => new ConflictError(InvitationErrorCode.TooManySignUps, "Too many sign-ups by one invitation"),
  studentAccountRequired: () =>
    new ForbiddenError(InvitationErrorCode.StudentAccountRequired, "Only a student account can accept an invitation"),
};

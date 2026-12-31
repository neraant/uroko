import { ProfileErrorCode } from "@workspace/contract/profile/profile.error-code";
import { ConflictError, ForbiddenError, NotFoundError } from "#src/shared/error/app.error";

export const AccountDeletionErrors = {
  linkInvalid: () => new NotFoundError(ProfileErrorCode.DeletionLinkInvalid, "The deletion link does not work"),
  notOwnAccount: () => new ForbiddenError(ProfileErrorCode.DeletionNotOwnAccount, "Only the owner can do this"),
  tooManyEmails: () => new ConflictError(ProfileErrorCode.DeletionTooManyEmails, "Too many deletion emails in an hour"),
  lastAdmin: () => new ConflictError(ProfileErrorCode.LastAdmin, "The last admin cannot be deleted"),
};

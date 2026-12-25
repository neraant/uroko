import { GroupErrorCode } from "@workspace/contract/group/group.error-code";
import { ConflictError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const GroupErrors = {
  notFound: () => new NotFoundError(GroupErrorCode.NotFound, "Group not found"),
  memberNotFound: () => new NotFoundError(GroupErrorCode.MemberNotFound, "Group member not found"),
  studentNotFound: () => new NotFoundError(GroupErrorCode.StudentNotFound, "Active student not found"),
  memberExists: () => new ConflictError(GroupErrorCode.MemberExists, "The student is already in the group"),
  personalPriceRequired: () =>
    new ValidationError(
      GroupErrorCode.PersonalPriceRequired,
      "A student with another currency needs a personal price in the group",
    ),
};

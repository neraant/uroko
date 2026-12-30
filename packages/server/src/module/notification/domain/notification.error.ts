import { NotificationErrorCode } from "@workspace/contract/notification/notification.error-code";
import { ForbiddenError, NotFoundError } from "#src/shared/error/app.error";

export const NotificationErrors = {
  notFound: () => new NotFoundError(NotificationErrorCode.NotFound, "Notification not found"),
  typeUnavailable: () =>
    new ForbiddenError(NotificationErrorCode.TypeUnavailable, "This role does not get notifications of this type"),
};

import { GoogleErrorCode } from "@workspace/contract/google/google.error-code";
import { ConflictError, ForbiddenError, NotFoundError } from "#src/shared/error/app.error";

export const GoogleErrors = {
  notConnected: () => new NotFoundError(GoogleErrorCode.NotConnected, "Google Calendar is not connected"),
  reconnectNeeded: () => new ConflictError(GoogleErrorCode.ReconnectNeeded, "Access to Google is lost"),
  calendarNotFound: () => new NotFoundError(GoogleErrorCode.CalendarNotFound, "Calendar not found"),
  onlyOwner: () => new ForbiddenError(GoogleErrorCode.OnlyOwner, "Only the tutor can connect their own Google account"),
};

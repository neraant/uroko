export const NotificationErrorCode = {
  NotFound: "NOTIFICATION_NOT_FOUND",
  TypeUnavailable: "NOTIFICATION_TYPE_UNAVAILABLE",
} as const;
export type NotificationErrorCodeType = (typeof NotificationErrorCode)[keyof typeof NotificationErrorCode];

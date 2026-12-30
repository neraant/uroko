export const ReminderErrorCode = {
  NoDebt: "REMINDER_NO_DEBT",
  NoAccount: "REMINDER_NO_ACCOUNT",
  AlreadySent: "REMINDER_ALREADY_SENT",
} as const;
export type ReminderErrorCodeType = (typeof ReminderErrorCode)[keyof typeof ReminderErrorCode];

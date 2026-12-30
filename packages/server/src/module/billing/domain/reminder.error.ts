import { ReminderErrorCode } from "@workspace/contract/billing/reminder.error-code";
import { ConflictError } from "#src/shared/error/app.error";

export const ReminderErrors = {
  noDebt: () => new ConflictError(ReminderErrorCode.NoDebt, "The student has no debt"),
  noAccount: () => new ConflictError(ReminderErrorCode.NoAccount, "The student has no account to notify"),
  alreadySent: () => new ConflictError(ReminderErrorCode.AlreadySent, "A reminder was already sent today"),
};

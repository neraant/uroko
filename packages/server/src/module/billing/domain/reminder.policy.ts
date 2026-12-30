import { ReminderState, type ReminderStateType } from "@workspace/contract/billing/overview.schema";
import { toZonedDay } from "#src/shared/time/zoned-day";

type DebtorType = { userId: string | null; access: "active" | "archived" | "disconnected" };

type ReminderTimeType = { lastSentAt: Date | undefined; now: Date; timeZone: string };

export function getReminderState(
  debtor: DebtorType,
  { lastSentAt, now, timeZone }: ReminderTimeType,
): ReminderStateType {
  if (debtor.userId === null || debtor.access === "disconnected") {
    return ReminderState.NoAccount;
  }
  return lastSentAt && toZonedDay(lastSentAt, timeZone) === toZonedDay(now, timeZone)
    ? ReminderState.SentToday
    : ReminderState.Available;
}

import { BusySlotErrorCode } from "@workspace/contract/lesson/busy-slot.error-code";
import { NotFoundError } from "#src/shared/error/app.error";

export const BusySlotErrors = {
  notFound: () => new NotFoundError(BusySlotErrorCode.NotFound, "Busy time not found"),
};

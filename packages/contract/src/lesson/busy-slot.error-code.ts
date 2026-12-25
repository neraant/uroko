export const BusySlotErrorCode = {
  NotFound: "BUSY_SLOT_NOT_FOUND",
} as const;
export type BusySlotErrorCodeType = (typeof BusySlotErrorCode)[keyof typeof BusySlotErrorCode];

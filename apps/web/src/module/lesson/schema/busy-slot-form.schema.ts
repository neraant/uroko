import { z } from "zod";

export const busySlotFormSchema = z
  .object({
    title: z.string().trim().max(120),
    startDate: z.iso.date(),
    startTime: z.iso.time({ precision: -1 }),
    endDate: z.iso.date(),
    endTime: z.iso.time({ precision: -1 }),
  })
  .refine(({ startDate, startTime, endDate, endTime }) => `${endDate}${endTime}` > `${startDate}${startTime}`, {
    path: ["endTime"],
    params: { reason: "endBeforeStart" },
  });
export type BusySlotFormType = z.infer<typeof busySlotFormSchema>;

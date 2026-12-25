import { z } from "zod";

export const usedSpaceSchema = z.object({ filesBytes: z.number().int(), recordingsBytes: z.number().int() });
export type UsedSpaceType = z.infer<typeof usedSpaceSchema>;

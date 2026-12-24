import { z } from "zod";

export const devMailSchema = z.object({
  id: z.string(),
  sentAt: z.iso.datetime(),
  to: z.object({ email: z.email(), name: z.string().optional() }),
  subject: z.string(),
  html: z.string(),
  text: z.string(),
});
export type DevMailType = z.infer<typeof devMailSchema>;

export const devMailListSchema = z.array(devMailSchema);

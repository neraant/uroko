import { z } from "zod";

const distinctIdSchema = z.uuid();

export const analyticsEventSchema = z.discriminatedUnion("name", [
  z.object({
    name: z.literal("get_started_clicked"),
    distinctId: distinctIdSchema,
    locale: z.enum(["en", "ru"]),
  }),
  z.object({
    name: z.literal("sign_up_completed"),
    distinctId: distinctIdSchema,
    method: z.enum(["password", "google"]),
  }),
]);

export type AnalyticsEventType = z.infer<typeof analyticsEventSchema>;

export type AnalyticsPortType = {
  track: (event: AnalyticsEventType) => Promise<void>;
};

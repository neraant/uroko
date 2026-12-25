import { z } from "zod";
import { UserRole } from "#src/auth/auth.schema";

export const CallStatus = {
  /** Joining has not opened yet. */
  Early: "early",
  /** The tutor has not started the call yet. */
  Waiting: "waiting",
  Open: "open",
  Ended: "ended",
  Cancelled: "cancelled",
  /** The lesson is in Google Meet or in person. */
  Elsewhere: "elsewhere",
} as const;
export type CallStatusType = (typeof CallStatus)[keyof typeof CallStatus];

export const callInputSchema = z.object({ id: z.uuid() });
export type CallInputType = z.infer<typeof callInputSchema>;

export const callDtoSchema = z.object({
  status: z.enum(CallStatus),
  topic: z.string().nullable(),
  startsAt: z.date(),
  opensAt: z.date(),
});
export type CallDtoType = z.infer<typeof callDtoSchema>;

/** The LiveKit attribute that tells everyone in the call who a participant is. */
export const callAttributesSchema = z.object({ role: z.enum(UserRole) });
export type CallAttributesType = z.infer<typeof callAttributesSchema>;

export const callConnectionSchema = z.object({ serverUrl: z.string(), token: z.string() });
export type CallConnectionType = z.infer<typeof callConnectionSchema>;

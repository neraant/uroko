import { z } from "zod";
import { UserRole } from "#src/auth/auth.schema";

export const CallStatus = {
  /** Joining has not opened yet. */
  Early: "early",
  /** The tutor has not started the call yet. */
  Waiting: "waiting",
  Open: "open",
  Removed: "removed",
  Ended: "ended",
  Cancelled: "cancelled",
  Meet: "meet",
  InPerson: "inPerson",
} as const;
export type CallStatusType = (typeof CallStatus)[keyof typeof CallStatus];

export const callInputSchema = z.object({ id: z.uuid() });
export type CallInputType = z.infer<typeof callInputSchema>;

export const callParticipantInputSchema = callInputSchema.extend({ userId: z.string().min(1) });
export type CallParticipantInputType = z.infer<typeof callParticipantInputSchema>;

export const setHandInputSchema = callInputSchema.extend({ isRaised: z.boolean() });
export type SetHandInputType = z.infer<typeof setHandInputSchema>;

export const showMaterialInputSchema = callInputSchema.extend({ fileId: z.uuid() });
export type ShowMaterialInputType = z.infer<typeof showMaterialInputSchema>;

export const MATERIAL_SHOWN_EVENT = "call.materialShown";
export const materialShownSchema = z.object({ fileId: z.uuid(), shownBy: z.string() });
export type MaterialShownType = z.infer<typeof materialShownSchema>;

export const removedParticipantDtoSchema = z.object({ userId: z.string(), name: z.string() });
export type RemovedParticipantDtoType = z.infer<typeof removedParticipantDtoSchema>;

export const callDtoSchema = z.object({
  status: z.enum(CallStatus),
  topic: z.string().nullable(),
  startsAt: z.date(),
  opensAt: z.date(),
  closesWithoutTutorAt: z.date().nullable(),
  isTutor: z.boolean(),
  meetUrl: z.string().nullable(),
});
export type CallDtoType = z.infer<typeof callDtoSchema>;

export const callAttributesSchema = z.object({
  role: z.enum(UserRole),
  handRaisedAt: z.iso.datetime().optional(),
});
export type CallAttributesType = z.infer<typeof callAttributesSchema>;

export const callConnectionSchema = z.object({ serverUrl: z.string(), token: z.string() });
export type CallConnectionType = z.infer<typeof callConnectionSchema>;

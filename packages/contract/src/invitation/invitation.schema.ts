import { z } from "zod";
import { newPasswordSchema } from "#src/auth/auth.schema";
import { localeSchema } from "#src/shared/locale.schema";
import { textSchema } from "#src/shared/text.schema";

export const InvitationState = { NotInvited: "notInvited", Invited: "invited", Connected: "connected" } as const;

export const NotInvitedReason = { Never: "never", Expired: "expired", Disconnected: "disconnected" } as const;

export const studentIdInputSchema = z.object({ id: z.uuid() });
export type StudentIdInputType = z.infer<typeof studentIdInputSchema>;

const emailSchema = z.email().max(254);

export const inviteEmailSchema = z.object({ email: emailSchema });

export const inviteStudentInputSchema = z.object({
  id: z.uuid(),
  email: emailSchema.nullable(),
  locale: localeSchema,
});
export type InviteStudentInputType = z.infer<typeof inviteStudentInputSchema>;

export const studentAccessDtoSchema = z.discriminatedUnion("state", [
  z.object({
    state: z.literal(InvitationState.NotInvited),
    reason: z.enum(NotInvitedReason),
    cardEmail: z.string().nullable(),
  }),
  z.object({
    state: z.literal(InvitationState.Invited),
    url: z.url(),
    email: z.string().nullable(),
    cardEmail: z.string().nullable(),
    expiresAt: z.date(),
  }),
  z.object({ state: z.literal(InvitationState.Connected), accountEmail: z.string() }),
]);
export type StudentAccessDtoType = z.infer<typeof studentAccessDtoSchema>;

export const invitationTokenInputSchema = z.object({ token: z.string().min(1).max(200) });
export type InvitationTokenInputType = z.infer<typeof invitationTokenInputSchema>;

export const signUpInvitedInputSchema = invitationTokenInputSchema.extend({
  name: textSchema.min(1).max(200),
  email: emailSchema,
  password: newPasswordSchema,
});
export type SignUpInvitedInputType = z.infer<typeof signUpInvitedInputSchema>;

export const invitationPreviewDtoSchema = z.object({ tutorName: z.string(), email: z.string().nullable() });
export type InvitationPreviewDtoType = z.infer<typeof invitationPreviewDtoSchema>;

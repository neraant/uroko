import {
  invitationPreviewDtoSchema,
  invitationTokenInputSchema,
  inviteStudentInputSchema,
  signUpInvitedInputSchema,
  studentAccessDtoSchema,
  studentIdInputSchema,
} from "#src/invitation/invitation.schema";
import { oc } from "#src/shared/base.contract";

const tags = ["Invitation"];

export const invitationContract = {
  get: oc
    .route({ method: "GET", path: "/students/{id}/access", summary: "Show how a student is connected", tags })
    .input(studentIdInputSchema)
    .output(studentAccessDtoSchema),
  create: oc
    .route({ method: "POST", path: "/students/{id}/invitation", summary: "Invite a student again or anew", tags })
    .input(inviteStudentInputSchema)
    .output(studentAccessDtoSchema),
  revoke: oc
    .route({ method: "DELETE", path: "/students/{id}/invitation", summary: "Cancel the open invitation", tags })
    .input(studentIdInputSchema)
    .output(studentAccessDtoSchema),
  disconnect: oc
    .route({ method: "POST", path: "/students/{id}/disconnect", summary: "Close the access of a student", tags })
    .input(studentIdInputSchema)
    .output(studentAccessDtoSchema),
  preview: oc
    .route({ method: "GET", path: "/invitations/{token}", summary: "Show who invites", tags })
    .input(invitationTokenInputSchema)
    .output(invitationPreviewDtoSchema),
  signUp: oc
    .route({
      method: "POST",
      path: "/invitations/{token}/sign-up",
      summary: "Create a student account and send a confirmation email",
      tags,
    })
    .input(signUpInvitedInputSchema),
  accept: oc
    .route({ method: "POST", path: "/invitations/{token}/accept", summary: "Connect to the tutor", tags })
    .input(invitationTokenInputSchema),
};

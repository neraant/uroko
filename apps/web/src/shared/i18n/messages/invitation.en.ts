import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";

export const invitationEn = {
  page: {
    title: "Invitation",
  },
  access: {
    title: "Access to Uroko",
    state: {
      notInvited: "Not invited",
      invited: "Invited",
      connected: "Connected",
    },
    reason: {
      never: "Invite the student, and they will see their lessons, homework and payments.",
      expired: "The last invitation has expired. Send a new one.",
      disconnected: "The student is disconnected and sees nothing. Invite them to open the access again.",
    },
    sentTo: "The invitation was sent to {email}. It is valid until {date}.",
    linkOnly: "Send this link to the student yourself. It works once and is valid until {date}.",
    connectedAs: "The student signs in as {email}.",
    email: "Student’s email",
    send: "Send invitation",
    sendAgain: "Send a new invitation",
    sendAgainHint: "The current link will stop working.",
    createLink: "Get a link",
    link: "Invitation link",
    copy: "Copy link",
    copied: "Link copied",
    copyFailed: "Couldn’t copy. Select the link and copy it yourself.",
    revoke: "Cancel invitation",
    disconnect: "Disconnect",
    disconnectTitle: "Disconnect this student?",
    disconnectDescription:
      "They will lose access to lessons, homework, chats and files right away. The card and its history stay with you.",
    keep: "Keep connected",
  },
  errors: {
    [InvitationErrorCode.NotFound]: "This invitation doesn’t exist. Check that you opened the whole link.",
    [InvitationErrorCode.StudentNotFound]: "We couldn’t find this student.",
    [InvitationErrorCode.Expired]: "This invitation has expired. Ask your tutor for a new one.",
    [InvitationErrorCode.Closed]: "This invitation was already used or cancelled. Ask your tutor for a new one.",
    [InvitationErrorCode.TooManyEmails]:
      "You have sent this student 5 emails in a day. Copy the link and send it yourself.",
    [InvitationErrorCode.AlreadyConnected]: "This student is already connected.",
    [InvitationErrorCode.AnotherCard]: "Your account is already connected to this tutor.",
    [InvitationErrorCode.StudentAccountRequired]: "Only a student account can accept an invitation.",
  },
} as const;

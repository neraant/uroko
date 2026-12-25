import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";

export const invitationEn = {
  page: {
    title: "Invitation",
    heading: "{tutorName} invites you to Uroko",
    signUp: "Create an account, and you’ll see your lessons, homework and payments.",
    accept: "Accept, and you’ll see your lessons, homework and payments with this tutor.",
    signedInAs: "You’re signed in as {email}.",
    submit: "Accept invitation",
    accepted: "You’re connected to {tutorName}",
    otherAccount: "Use another account",
    wrongRole: {
      title: "You need a student account",
      description:
        "You’re signed in as {email}, and this is not a student account. Sign out and create one with another email.",
      action: "Sign out and continue",
    },
    invalid: {
      title: "This invitation doesn’t work",
      action: "Go to Uroko",
    },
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
    sendAgain: "Send again",
    sentAgain: "A new invitation is sent. The old link no longer works.",
    replaceHint: "The email will have a new link, and the current one will stop working.",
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
    [InvitationErrorCode.TooManySignUps]: "Too many attempts with this invitation. Try again in an hour.",
    [InvitationErrorCode.StudentAccountRequired]: "Only a student account can accept an invitation.",
  },
} as const;

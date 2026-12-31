import { ProfileErrorCode } from "@workspace/contract/profile/profile.error-code";

export const profileEn = {
  fields: {
    name: "Name",
    language: "Language",
    timeZone: "Time zone",
    currency: "Currency",
    lessonDuration: "Lesson duration, minutes",
    lessonPrice: "Lesson price",
  },
  placeholders: {
    currency: "Choose a currency",
  },
  hints: {
    timeZone: "All times in Uroko are shown in this time zone.",
    teaching: "We fill these in for you when you plan a new lesson. You can change them in each lesson.",
    lessonDuration: "From {min, number} to {max, number} minutes",
    lessonPrice: "For one student. Leave it empty if you have no usual price.",
  },
  save: "Save",
  saved: "Saved",
  timeZoneBanner: {
    title: "Your device is in another time zone",
    description: "Uroko shows times in {saved}, and this device is set to {browser}.",
    switch: "Switch to device time",
    keep: "Keep as is",
  },
  deletion: {
    title: "Delete account",
    description: "First we’ll show what will be lost. Then we’ll send you an email with a link to confirm.",
    open: "Delete account",
    intro: {
      tutor: "Everything in your account will be deleted forever. Your students will lose access to it too:",
      student: "Your account will be deleted forever. You will lose access to:",
      admin: "Your account will be deleted forever.",
    },
    empty: {
      tutor: "Your account will be deleted forever. It has no students, lessons or files yet.",
      student: "Your account will be deleted forever. No tutor is connected to it.",
    },
    losses: {
      students:
        "{count, plural, one {# student with their card and notes} other {# students with their cards and notes}}",
      groups: "{count, plural, one {# group} other {# groups}}",
      tutors: "{count, plural, one {# tutor and the chat with them} other {# tutors and the chats with them}}",
      lessons: "{count, plural, one {# lesson} other {# lessons}}",
      homework: "{count, plural, one {# homework assignment} other {# homework assignments}}",
      boards: "{count, plural, one {# whiteboard} other {# whiteboards}}",
      messages: "{count, plural, one {# chat message} other {# chat messages}}",
      files: "{count, plural, one {# file} other {# files}}",
      payments: "{count, plural, one {# payment} other {# payments}}",
    },
    kept: "Your tutors keep your student card, payments and submitted homework. Your messages will be signed “Deleted user”.",
    cancel: "Cancel",
    send: "Send me the link",
    sent: {
      title: "Check your email",
      description: "We sent you a link to confirm the deletion. It works once, for 1 hour. Nothing is deleted yet.",
      close: "Close",
    },
    confirm: {
      title: "Delete your account?",
      warning: "This cannot be undone.",
      submit: "Delete forever",
      keep: "Keep my account",
    },
    invalidLink: {
      title: "This link no longer works",
      description: "It works once, for 1 hour, and only in the account that asked for it. You can ask for a new one.",
      action: "Go to account settings",
    },
  },
  errors: {
    [ProfileErrorCode.DeletionLinkInvalid]: "This link no longer works. Ask for a new one.",
    [ProfileErrorCode.DeletionNotOwnAccount]: "Only the owner can delete this account.",
    [ProfileErrorCode.DeletionTooManyEmails]:
      "We’ve already sent several links. Check your email or try again in an hour.",
    [ProfileErrorCode.LastAdmin]: "You are the only administrator, so this account can’t be deleted.",
  },
} as const;

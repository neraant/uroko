import { ChatErrorCode, type ChatErrorCodeType } from "@workspace/contract/chat/chat.error-code";

export const chatEn = {
  list: {
    title: "Chats",
    group: "Group",
    you: "You: {text}",
    noMessages: "No messages yet",
    unread: "{count, plural, one {# unread message} other {# unread messages}}",
    empty: {
      title: "Silent as a fish",
      description: "Your conversations will appear here.",
    },
  },
  card: {
    title: "Chat",
    back: "Back to chats",
  },
  lesson: {
    title: "Chat",
    empty: "Messages with the participants will appear here.",
  },
  room: {
    messages: "Messages",
    showEarlier: "Show earlier messages",
    empty: "No messages yet. Write the first one.",
    readOnly: "You can read this chat but not write in it: your tutor moved you to the archive.",
  },
  composer: {
    label: "Message",
    placeholder: "Write a message",
    send: "Send",
  },
  message: {
    administrator: "Administrator",
    deletedUser: "Deleted user",
    sent: "Sent",
    read: "Read",
    sending: "Sending",
    notSent: "Not sent",
    sendAgain: "Send again",
    discard: "Delete",
  },
  errors: {
    [ChatErrorCode.NotFound]: "This chat doesn’t exist, or you no longer have access to it.",
    [ChatErrorCode.ReadOnly]: "You can read this chat but not write in it: your tutor moved you to the archive.",
    [ChatErrorCode.MessageIdTaken]: "This message could not be saved. Delete it and write it again.",
  } satisfies Record<ChatErrorCodeType, string>,
} as const;

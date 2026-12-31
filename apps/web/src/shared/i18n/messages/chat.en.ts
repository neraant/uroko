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
  unread: {
    tutor: "Tutor: {name}",
    title: "Unread messages",
    empty: "You’ve read everything.",
    more: "And {count, plural, one {# more chat} other {# more chats}}.",
    openChats: "Open chats",
  },
  card: {
    title: "Chat",
    back: "Back to chats",
  },
  lesson: {
    title: "Chat",
    empty: "The chat will open here when the student joins Uroko.",
    backToChat: "Back to the chat",
  },
  room: {
    messages: "Messages",
    materials: "Materials",
    showEarlier: "Show earlier messages",
    empty: "No messages yet. Write the first one.",
    readOnly: "You can read this chat but not write in it: your tutor moved you to the archive.",
  },
  composer: {
    label: "Message",
    placeholder: "Write a message",
    send: "Send",
    attach: "Attach files",
    empty: "Write a message or attach a file.",
    filesMax: "You can attach up to {max, number} files to one message.",
    filesNotReady: "Wait until the files are uploaded, and remove those that failed.",
  },
  materials: {
    list: "Files and links",
    you: "You",
    showEarlier: "Show earlier materials",
    empty: {
      title: "No materials yet",
      description: "Files and links sent in this chat will appear here.",
    },
  },
  message: {
    administrator: "Administrator",
    deletedUser: "Deleted user",
    files: "Attached files",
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

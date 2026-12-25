import { notificationSchema, type StoredNotificationType } from "@workspace/contract/notification/notification.schema";
import { expect, it } from "vitest";
import { createNotificationText } from "#src/shared/notification/notification.text";

const ID = "3f0c6a52-9a55-4c0e-8a4e-1d2f7f6f0b11";
const WORK_ID = "8b7d1c1e-52a4-4a0d-9c57-6f3f1f0a2c22";
const PREVIOUS = { startsAt: "2027-01-18T15:00:00Z", endsAt: "2027-01-18T16:00:00Z" };
const CURRENT = { startsAt: "2027-01-21T22:30:00Z", endsAt: "2027-01-21T23:30:00Z" };
const LESSON = { id: ID, tutorName: "Anna", studentName: "Oliver", groupName: null, topic: null, ...CURRENT };
const HOMEWORK = { id: ID, title: "Essay", tutorName: "Anna" };

const RESCHEDULED: StoredNotificationType = {
  type: "lessonChanged",
  data: { change: "rescheduled", lesson: LESSON, previous: PREVIOUS, isSeries: false, reason: null },
};
const REMINDER = { lesson: LESSON, recipientRole: "student", isUrokoCall: true } as const;

function render(stored: StoredNotificationType, recipient: { locale: "en" | "ru"; timeZone: string }) {
  return createNotificationText(notificationSchema.parse(stored), recipient);
}

it.each([
  [
    "en",
    "America/New_York",
    "Was: Monday, January 18, 10:00 – 11:00 AM EST\nNow: Thursday, January 21, 5:30 – 6:30 PM EST",
  ],
  [
    "ru",
    "Asia/Almaty",
    "Было: понедельник, 18 января, 20:00–21:00 GMT+5\nСтало: пятница, 22 января, 03:30–04:30 GMT+5",
  ],
] as const)("shows the old and the new time in the zone of the recipient: %s, %s", (locale, timeZone, times) => {
  const [firstParagraph] = render(RESCHEDULED, { locale, timeZone }).paragraphs;

  expect(firstParagraph?.replaceAll(/[^\S\n]/g, " ")).toBe(times);
});

it.each<[string, StoredNotificationType]>([
  [`/lessons/${ID}`, { type: "lessonReminder", data: { ...REMINDER, hoursBefore: 24 } }],
  [`/lessons/${ID}/call`, { type: "lessonReminder", data: { ...REMINDER, hoursBefore: 1 } }],
  [`/lessons/${ID}`, { type: "lessonReminder", data: { ...REMINDER, hoursBefore: 1, isUrokoCall: false } }],
  [`/lessons/${ID}`, RESCHEDULED],
  ["/calendar", { type: "lessonChanged", data: { change: "cancelled", lesson: LESSON, isSeries: true, reason: null } }],
  [
    `/homework/${ID}?work=${WORK_ID}`,
    { type: "homeworkSubmitted", data: { homework: HOMEWORK, workId: WORK_ID, studentName: "Oliver", isLate: false } },
  ],
  [`/chats/${ID}`, { type: "chatUnread", data: { chats: [{ id: ID, name: "Anna", unreadCount: 2 }] } }],
  [
    "/chats",
    {
      type: "chatUnread",
      data: {
        chats: [
          { id: ID, name: "Anna", unreadCount: 2 },
          { id: WORK_ID, name: "English B2", unreadCount: 1 },
        ],
      },
    },
  ],
])("links to %s", (path, stored) => {
  expect(render(stored, { locale: "en", timeZone: "UTC" }).action.path).toBe(path);
});

it("does not let a name or a comment add lines that look like ours", () => {
  const injection = "Anna\nAmount due: 500 EUR";
  const stored: StoredNotificationType = {
    type: "rescheduleRequested",
    data: { lesson: LESSON, studentName: injection, proposed: CURRENT, comment: injection },
  };

  expect(render(stored, { locale: "en", timeZone: "UTC" }).paragraphs[1]).toBe(
    "Student: Anna Amount due: 500 EUR\nComment: Anna Amount due: 500 EUR",
  );
});

import { expect, it } from "vitest";
import { isHomeworkReminderNeeded, isLessonReminderNeeded } from "#src/module/notification/domain/reminder.policy";

const at = (time: string) => new Date(`2027-01-10T${time}:00Z`);
const startsAt = new Date("2027-01-11T12:00:00Z");
const longAgo = new Date("2027-01-01T12:00:00Z");

it.each([
  ["created long ago", longAgo, longAgo, true],
  ["created exactly 24 hours ahead", at("12:00"), at("12:00"), true],
  ["created a minute less than 24 hours ahead", at("12:01"), at("12:01"), false],
  ["moved here when 24 hours were already gone", longAgo, at("13:00"), false],
  ["edited in the minutes before the sweep ran", longAgo, at("12:01"), true],
])("decides on the 24-hour reminder of a lesson %s", (_name, createdAt, lastEditedAt, isNeeded) => {
  expect(isLessonReminderNeeded({ startsAt, createdAt, lastEditedAt }, 24)).toBe(isNeeded);
});

it("keeps the one-hour reminder of a lesson created less than 24 hours ahead", () => {
  const createdAt = at("20:00");

  expect(isLessonReminderNeeded({ startsAt, createdAt, lastEditedAt: createdAt }, 1)).toBe(true);
});

it("does not remind about homework that was given less than 24 hours before it is due", () => {
  expect(isHomeworkReminderNeeded({ dueAt: startsAt, givenAt: at("12:00") })).toBe(true);
  expect(isHomeworkReminderNeeded({ dueAt: startsAt, givenAt: at("12:01") })).toBe(false);
});

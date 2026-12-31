import type { CalendarLessonDtoType } from "@workspace/contract/lesson/calendar.schema";
import { describe, expect, it } from "vitest";
import { getUpcomingRange, groupUpcoming } from "@/module/lesson/utils/upcoming-lessons";

const WARSAW = "Europe/Warsaw";
const NOW = new Date("2027-01-15T12:00:00Z");
const IN_MEET = { format: "meet" as const, meetUrl: "https://meet.google.com/abc-defg-hij" };
const HOUR_MS = 3_600_000;

const lesson = (id: string, startsAt: string, changes: Partial<CalendarLessonDtoType> = {}): CalendarLessonDtoType => ({
  id,
  startsAt: new Date(startsAt),
  endsAt: new Date(Date.parse(startsAt) + HOUR_MS),
  format: "uroko",
  status: "scheduled",
  meetUrl: null,
  topic: null,
  name: "Mia",
  isGroup: false,
  ...changes,
});
const toIds = (lessons: CalendarLessonDtoType[]) => lessons.map(({ id }) => id);

describe("the range of upcoming lessons", () => {
  it.each([
    ["2027-01-15T12:00:00Z", WARSAW, "2027-01-14T23:00:00.000Z", "2027-01-22T23:00:00.000Z"],
    ["2027-01-15T23:30:00Z", WARSAW, "2027-01-15T23:00:00.000Z", "2027-01-23T23:00:00.000Z"],
    ["2027-03-25T12:00:00Z", WARSAW, "2027-03-24T23:00:00.000Z", "2027-04-01T22:00:00.000Z"],
    ["2027-01-15T03:00:00Z", "America/New_York", "2027-01-14T05:00:00.000Z", "2027-01-22T05:00:00.000Z"],
  ])("at %s in %s is today and 7 whole days after it", (now, timeZone, from, to) => {
    const range = getUpcomingRange(new Date(now), timeZone);

    expect([range.from.toISOString(), range.to.toISOString()]).toEqual([from, to]);
  });
});

describe("grouping upcoming lessons", () => {
  it("splits days by the clock of the tutor and marks tomorrow", () => {
    const { today, laterDays } = groupUpcoming(
      [
        lesson("late today", "2027-01-15T22:30:00Z"),
        lesson("after midnight", "2027-01-15T23:30:00Z"),
        lesson("tomorrow", "2027-01-16T10:00:00Z"),
        lesson("last day", "2027-01-22T10:00:00Z"),
      ],
      NOW,
      WARSAW,
    );

    expect(toIds(today)).toEqual(["late today"]);
    expect(laterDays.map(({ lessons, ...day }) => ({ ...day, ids: toIds(lessons) }))).toEqual([
      { date: "2027-01-16", isTomorrow: true, ids: ["after midnight", "tomorrow"] },
      { date: "2027-01-22", isTomorrow: false, ids: ["last day"] },
    ]);
  });

  it("keeps a lesson that goes on over midnight in today", () => {
    const { today } = groupUpcoming(
      [lesson("over midnight", "2027-01-14T22:30:00Z")],
      new Date("2027-01-14T23:10:00Z"),
      WARSAW,
    );

    expect(toIds(today)).toEqual(["over midnight"]);
  });

  it("leaves out cancelled lessons and keeps those already held today", () => {
    const { today } = groupUpcoming(
      [
        lesson("held", "2027-01-15T08:00:00Z", { status: "completed" }),
        lesson("cancelled", "2027-01-15T14:00:00Z", { status: "cancelled" }),
      ],
      NOW,
      WARSAW,
    );

    expect(toIds(today)).toEqual(["held"]);
  });
});

describe("the nearest call", () => {
  const ended = lesson("ended", "2027-01-15T10:00:00Z");
  const running = lesson("running", "2027-01-15T11:30:00Z");
  const next = lesson("next", "2027-01-16T10:00:00Z");

  it.each([
    ["the lesson that goes on now", [ended, running, next], "running"],
    ["the next one when nothing goes on", [ended, next], "next"],
    ["not a cancelled lesson", [{ ...running, status: "cancelled" as const }, next], "next"],
    ["not a lesson held outside Uroko", [{ ...running, format: "in_person" as const }, next], "next"],
    ["a lesson in Google Meet with a link", [{ ...running, ...IN_MEET }, next], "running"],
    ["not a lesson in Google Meet without a link", [{ ...running, format: "meet" as const }, next], "next"],
    ["none when every lesson is over", [ended], null],
  ])("is %s", (_, lessons, id) => {
    expect(groupUpcoming(lessons, NOW, WARSAW).nextCallId).toBe(id);
  });
});

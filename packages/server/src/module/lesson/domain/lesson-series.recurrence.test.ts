import { describe, expect, it } from "vitest";
import {
  getGenerationHorizon,
  listOccurrenceDates,
  type RecurrenceType,
  splitRecurrence,
  toOccurrenceTime,
} from "#src/module/lesson/domain/lesson-series.recurrence";

const MONDAY = 1;
const WEDNESDAY = 3;
const FRIDAY = 5;
const SUNDAY = 7;

const weekly: RecurrenceType = {
  startDate: "2027-01-04",
  isoWeekdays: [MONDAY],
  intervalWeeks: 1,
  endDate: null,
  occurrenceCount: null,
};

describe("listOccurrenceDates", () => {
  it("repeats every week on the chosen days in calendar order", () => {
    const dates = listOccurrenceDates({ ...weekly, isoWeekdays: [FRIDAY, MONDAY] }, "2027-01-15");

    expect(dates).toEqual(["2027-01-04", "2027-01-08", "2027-01-11", "2027-01-15"]);
  });

  it("skips every other week as a whole", () => {
    const dates = listOccurrenceDates({ ...weekly, intervalWeeks: 2, isoWeekdays: [MONDAY, SUNDAY] }, "2027-02-07");

    expect(dates).toEqual(["2027-01-04", "2027-01-10", "2027-01-18", "2027-01-24", "2027-02-01", "2027-02-07"]);
  });

  it("starts on the first chosen day after the start date and counts the two weeks from it", () => {
    const dates = listOccurrenceDates({ ...weekly, startDate: "2027-01-06", intervalWeeks: 2 }, "2027-02-10");

    expect(dates).toEqual(["2027-01-11", "2027-01-25", "2027-02-08"]);
  });

  it("includes the end date and stops after it", () => {
    const recurrence = { ...weekly, endDate: "2027-01-18" };

    expect(listOccurrenceDates(recurrence, "2027-12-31")).toEqual(["2027-01-04", "2027-01-11", "2027-01-18"]);
    expect(listOccurrenceDates({ ...weekly, endDate: "2027-01-17" }, "2027-12-31")).toEqual([
      "2027-01-04",
      "2027-01-11",
    ]);
  });

  it("stops after the chosen number of lessons", () => {
    const recurrence = { ...weekly, isoWeekdays: [MONDAY, WEDNESDAY], occurrenceCount: 3 };

    expect(listOccurrenceDates(recurrence, "2027-12-31")).toEqual(["2027-01-04", "2027-01-06", "2027-01-11"]);
  });
});

describe("splitRecurrence", () => {
  it("shares the number of lessons between the two parts", () => {
    const recurrence = { ...weekly, occurrenceCount: 5 };

    const { before, following } = splitRecurrence(recurrence, "2027-01-18");

    expect(listOccurrenceDates(before, "2027-12-31")).toEqual(["2027-01-04", "2027-01-11"]);
    expect(listOccurrenceDates(following, "2027-12-31")).toEqual(["2027-01-18", "2027-01-25", "2027-02-01"]);
  });

  it("keeps the rhythm of a two-week series when it is split in the middle of a week", () => {
    const recurrence: RecurrenceType = {
      ...weekly,
      intervalWeeks: 2,
      isoWeekdays: [MONDAY, WEDNESDAY],
      endDate: "2027-02-03",
    };

    const { before, following } = splitRecurrence(recurrence, "2027-01-20");

    expect(listOccurrenceDates(before, "2027-12-31")).toEqual(["2027-01-04", "2027-01-06", "2027-01-18"]);
    expect(listOccurrenceDates(following, "2027-12-31")).toEqual(["2027-01-20", "2027-02-01", "2027-02-03"]);
  });

  it("leaves a series without an end endless only in its second part", () => {
    const { before, following } = splitRecurrence(weekly, "2027-01-18");

    expect(before.endDate).toBe("2027-01-17");
    expect(following).toEqual({ ...weekly, startDate: "2027-01-18" });
  });
});

describe("toOccurrenceTime", () => {
  const evening = { startTime: "18:00", timeZone: "Europe/Berlin", durationMinutes: 60 };
  const night = { startTime: "02:30", timeZone: "Europe/Berlin", durationMinutes: 60 };

  it.each([
    ["before clocks go forward", "2027-03-27", "2027-03-27T17:00:00.000Z", "2027-03-27T18:00:00.000Z"],
    ["after clocks go forward", "2027-03-28", "2027-03-28T16:00:00.000Z", "2027-03-28T17:00:00.000Z"],
    ["before clocks go back", "2027-10-30", "2027-10-30T16:00:00.000Z", "2027-10-30T17:00:00.000Z"],
    ["after clocks go back", "2027-10-31", "2027-10-31T17:00:00.000Z", "2027-10-31T18:00:00.000Z"],
  ])("keeps the tutor's hour %s", (_name, date, startsAt, endsAt) => {
    const time = toOccurrenceTime(evening, date);

    expect([time.startsAt.toISOString(), time.endsAt.toISOString()]).toEqual([startsAt, endsAt]);
  });

  it("moves a lesson from the skipped hour one hour later", () => {
    expect(toOccurrenceTime(night, "2027-03-28").startsAt.toISOString()).toBe("2027-03-28T01:30:00.000Z");
  });

  it("takes the first of two repeated hours and keeps the duration", () => {
    const { startsAt, endsAt } = toOccurrenceTime(night, "2027-10-31");

    expect(startsAt.toISOString()).toBe("2027-10-31T00:30:00.000Z");
    expect(endsAt.toISOString()).toBe("2027-10-31T01:30:00.000Z");
  });
});

describe("getGenerationHorizon", () => {
  it("is 12 months after today in the time zone of the tutor", () => {
    const now = new Date("2026-12-31T20:00:00Z");

    expect(getGenerationHorizon(now, "Europe/Berlin")).toBe("2027-12-31");
    expect(getGenerationHorizon(now, "Asia/Almaty")).toBe("2028-01-01");
  });
});

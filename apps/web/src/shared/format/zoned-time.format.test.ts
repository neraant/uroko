import { describe, expect, it } from "vitest";
import { toLocalTime, toMoment } from "@/shared/format/zoned-time.format";

describe("time in a chosen time zone", () => {
  it.each([
    ["Europe/Warsaw", "2027-01-15", "18:00", "2027-01-15T17:00:00.000Z"],
    ["Europe/Warsaw", "2027-07-15", "18:00", "2027-07-15T16:00:00.000Z"],
    ["America/New_York", "2027-01-15", "20:30", "2027-01-16T01:30:00.000Z"],
  ])("in %s reads %s %s as %s and back", (timeZone, date, time, moment) => {
    expect(toMoment({ date, time }, timeZone).toISOString()).toBe(moment);
    expect(toLocalTime(new Date(moment), timeZone)).toEqual({ date, time });
  });

  it("moves a time that the clock change skips an hour forward", () => {
    const moment = toMoment({ date: "2027-03-28", time: "02:30" }, "Europe/Warsaw");

    expect(toLocalTime(moment, "Europe/Warsaw")).toEqual({ date: "2027-03-28", time: "03:30" });
  });
});

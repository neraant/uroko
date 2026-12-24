import { formatTime, parseTime } from "@workspace/design-system/lib/time";
import { describe, expect, it } from "vitest";

describe("parseTime", () => {
  it.each([
    ["9", "09:00"],
    ["930", "09:30"],
    ["18:20", "18:20"],
    ["18.20", "18:20"],
    ["6:20 PM", "18:20"],
    ["6:20pm", "18:20"],
    ["12 am", "00:00"],
    ["12 pm", "12:00"],
  ])("reads %s as %s", (text, expected) => {
    expect(parseTime(text)).toBe(expected);
  });

  it.each(["", "24:00", "9:60", "13 pm", "0 am", "soon"])("rejects %j", (text) => {
    expect(parseTime(text)).toBeNull();
  });

  it.each(["en", "ru"] as const)("reads back what formatTime shows in %s", (locale) => {
    for (const value of ["00:05", "09:30", "12:00", "23:45"]) {
      expect(parseTime(formatTime(value, locale))).toBe(value);
    }
  });
});

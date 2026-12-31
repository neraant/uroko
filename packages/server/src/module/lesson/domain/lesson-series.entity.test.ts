import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { describe, expect, it } from "vitest";
import type { LessonAudienceType } from "#src/module/lesson/domain/lesson.entity";
import {
  changeSeries,
  extendSeries,
  type LessonSeriesType,
  type SeriesLessonType,
  stopGenerating,
} from "#src/module/lesson/domain/lesson-series.entity";

const NOW = new Date("2027-01-03T12:00:00Z");
const ALONE = { studentId: "anna", groupId: null } as LessonAudienceType;

const newSeries: LessonSeriesType = {
  id: "series",
  tutorId: "tutor",
  audience: { studentId: "anna", groupId: null },
  recurrence: {
    startDate: "2027-01-04",
    isoWeekdays: [1],
    intervalWeeks: 1,
    endDate: null,
    occurrenceCount: null,
  },
  startTime: "18:00",
  timeZone: "Europe/Berlin",
  durationMinutes: 60,
  format: LessonFormat.InPerson,
  meetUrl: null,
  price: { price: 20_00, currency: "EUR" },
  topic: null,
  generatedUntil: "2027-01-03",
};

function createIds(prefix: string): () => string {
  let count = 0;
  return () => `${prefix}-${++count}`;
}

const generate = (audience = ALONE, changes: Partial<LessonSeriesType> = {}) =>
  extendSeries({ series: { ...newSeries, ...changes }, audience, now: NOW, createId: createIds("lesson") });

const findByDate = (lessons: SeriesLessonType[], date: string): SeriesLessonType => {
  const lesson = lessons.find(({ seriesDate }) => seriesDate === date);
  if (!lesson) throw new Error(`No lesson on ${date}`);
  return lesson;
};

describe("extendSeries", () => {
  it("creates the lessons of the next 12 months", () => {
    const { series, lessons } = generate();

    expect(lessons).toHaveLength(53);
    expect(lessons.at(-1)?.seriesDate).toBe("2028-01-03");
    expect(series.generatedUntil).toBe("2028-01-03");
  });

  it("adds only the missing lessons when time has passed", () => {
    const { series } = generate();

    const later = extendSeries({
      series,
      audience: ALONE,
      now: new Date("2027-01-17T12:00:00Z"),
      createId: createIds("later"),
    });

    expect(later.lessons.map(({ seriesDate }) => seriesDate)).toEqual(["2028-01-10", "2028-01-17"]);
    expect(extendSeries({ ...later, audience: ALONE, now: NOW, createId: createIds("x") }).lessons).toEqual([]);
  });

  it("adds no lessons in the past after a long pause", () => {
    const { series } = generate();

    const { lessons } = extendSeries({
      series,
      audience: ALONE,
      now: new Date("2028-02-01T12:00:00Z"),
      createId: createIds("later"),
    });

    expect(lessons[0]?.seriesDate).toBe("2028-02-07");
  });
});

describe("stopGenerating", () => {
  it("ends an endless series after its last created lesson", () => {
    const { series } = generate();

    const stopped = stopGenerating(series);

    expect(stopped.recurrence.endDate).toBe("2028-01-03");
    const later = { audience: ALONE, now: new Date("2027-06-01T12:00:00Z"), createId: createIds("later") };
    expect(extendSeries({ ...later, series: stopped }).lessons).toEqual([]);
  });

  it.each([
    ["date", { endDate: "2027-02-01", occurrenceCount: null }],
    ["number of lessons", { endDate: null, occurrenceCount: 3 }],
  ])("does not change a series that already ended by its %s", (_name, end) => {
    const { series } = generate(ALONE, { recurrence: { ...newSeries.recurrence, ...end } });

    expect(stopGenerating(series)).toEqual(series);
  });
});

describe("changeSeries", () => {
  function change(
    generated: ReturnType<typeof generate>,
    fromDate: string,
    changes: Parameters<typeof changeSeries>[0]["changes"],
    { now = NOW, audience = ALONE } = {},
  ) {
    return changeSeries({ ...generated, audience, fromDate, changes, now, createId: createIds("new-series") });
  }

  it("splits the series and changes this and the following lessons", () => {
    const result = change(generate(), "2027-01-18", { startTime: "19:30", durationMinutes: 90 });

    expect(result.ended).toMatchObject({ id: "series", startTime: "18:00", recurrence: { endDate: "2027-01-17" } });
    expect(result.current).toMatchObject({
      id: "new-series-1",
      startTime: "19:30",
      recurrence: { startDate: "2027-01-18", endDate: null },
    });
    expect(result.lessons).toHaveLength(51);
    expect(result.lessons[0]).toMatchObject({
      seriesId: "new-series-1",
      startsAt: new Date("2027-01-18T18:30:00Z"),
      endsAt: new Date("2027-01-18T20:00:00Z"),
    });
    expect(findByDate(result.lessons, "2027-07-05").startsAt).toEqual(new Date("2027-07-05T17:30:00Z"));
  });

  it("does not split a series that changes from its first lesson", () => {
    const result = change(generate(), "2027-01-04", { topic: "Grammar" });

    expect(result.ended).toBeNull();
    expect(result.current).toMatchObject({ id: "series", topic: "Grammar" });
    expect(new Set(result.lessons.map(({ topic }) => topic))).toEqual(new Set(["Grammar"]));
  });

  it("leaves completed, started and cancelled lessons as they were", () => {
    const { series, lessons } = generate();
    const edited = lessons.map((lesson) => {
      if (lesson.seriesDate === "2027-01-04") return { ...lesson, status: LessonStatus.Completed };
      if (lesson.seriesDate === "2027-01-18") return { ...lesson, status: LessonStatus.Cancelled };
      return lesson;
    });

    const result = change(
      { series, lessons: edited },
      "2027-01-04",
      { startTime: "10:00", topic: "New" },
      {
        now: new Date("2027-01-11T17:30:00Z"),
      },
    );

    for (const date of ["2027-01-04", "2027-01-11", "2027-01-18"]) {
      expect(findByDate(result.lessons, date)).toEqual(findByDate(edited, date));
    }
    expect(findByDate(result.lessons, "2027-01-25")).toMatchObject({
      topic: "New",
      startsAt: new Date("2027-01-25T09:00:00Z"),
    });
  });

  it("keeps the one-off edits of a lesson and changes the rest of it", () => {
    const { series, lessons } = generate();
    const moved = { startsAt: new Date("2027-01-12T08:00:00Z"), endsAt: new Date("2027-01-12T09:00:00Z") };
    const edited = lessons.map((lesson) =>
      lesson.seriesDate === "2027-01-11" ? { ...lesson, ...moved, topic: "Exam" } : lesson,
    );

    const result = change({ series, lessons: edited }, "2027-01-04", {
      startTime: "10:00",
      topic: "New",
      price: { price: 30_00, currency: "EUR" },
    });

    expect(findByDate(result.lessons, "2027-01-11")).toMatchObject({
      ...moved,
      topic: "Exam",
      participants: [{ studentId: "anna", price: 30_00 }],
    });
  });

  it("changes the group price and keeps personal prices, even equal to the old group price", () => {
    const audience: LessonAudienceType = {
      studentId: null,
      groupId: "group",
      members: [
        { studentId: "anna", personalPrice: null },
        { studentId: "boris", personalPrice: { price: 20_00, currency: "EUR" } },
      ],
    };

    const result = change(generate(audience), "2027-01-04", { price: { price: 25_00, currency: "EUR" } }, { audience });

    expect(result.lessons[0]?.participants).toEqual([
      { studentId: "anna", price: 25_00, currency: "EUR" },
      { studentId: "boris", price: 20_00, currency: "EUR" },
    ]);
  });

  it("does not switch a group of ten to a call in Uroko", () => {
    const members = Array.from({ length: 10 }, (_, index) => ({ studentId: `s-${index}`, personalPrice: null }));
    const audience: LessonAudienceType = { studentId: null, groupId: "group", members };

    expect(() => change(generate(audience), "2027-01-04", { format: LessonFormat.Uroko }, { audience })).toThrow(
      expect.objectContaining({ code: LessonErrorCode.GroupTooLarge }),
    );
  });
});

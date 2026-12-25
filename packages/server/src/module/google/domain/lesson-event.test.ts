import { expect, it } from "vitest";
import { toLessonEvent } from "#src/module/google/domain/lesson-event";

it("describes a lesson with an ID that Google accepts and a link back to Uroko", () => {
  const lesson = {
    id: "01890A5D-AC96-774B-BCCE-B302099A8057",
    tutorId: "ada",
    isCancelled: false,
    audienceName: "Ada Lovelace",
    topic: "Fractions",
    startsAt: new Date("2027-01-10T10:00:00Z"),
    endsAt: new Date("2027-01-10T11:00:00Z"),
    timeZone: "Europe/Warsaw",
    meetUrl: null,
  };

  const event = toLessonEvent(lesson, "https://uroko.example");
  expect(event.id).toMatch(/^[0-9a-v]{5,1024}$/);
  expect(event).toMatchObject({
    title: "Ada Lovelace · Fractions",
    description: `https://uroko.example/lessons/${lesson.id}`,
  });
  expect(toLessonEvent({ ...lesson, topic: null }, "https://uroko.example").title).toBe("Ada Lovelace");
});

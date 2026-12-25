import type { GoogleEventType } from "#src/shared/service/google/google.port";

export type SyncedLessonType = {
  id: string;
  tutorId: string;
  isCancelled: boolean;
  audienceName: string;
  topic: string | null;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  meetUrl: string | null;
};

export const toEventId = (lessonId: string): string => lessonId.replaceAll("-", "").toLowerCase();

export function toLessonEvent(lesson: SyncedLessonType, baseUrl: string): GoogleEventType {
  const { id, audienceName, topic, startsAt, endsAt, timeZone, meetUrl } = lesson;
  return {
    id: toEventId(id),
    title: [audienceName, topic].filter(Boolean).join(" · "),
    description: [meetUrl, new URL(`/lessons/${id}`, baseUrl).toString()].filter(Boolean).join("\n"),
    startsAt,
    endsAt,
    timeZone,
    shouldCreateMeet: false,
  };
}

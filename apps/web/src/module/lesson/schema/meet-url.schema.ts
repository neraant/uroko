import {
  LessonFormat,
  type LessonFormatType,
  MEET_URL_FORMAT,
  meetUrlSchema,
} from "@workspace/contract/lesson/lesson.schema";
import type { z } from "zod";

type PlaceFormType = { format: LessonFormatType; meetUrl: string };

export function checkMeetUrl({ format, meetUrl }: PlaceFormType, context: z.RefinementCtx): void {
  const isFilled = format === LessonFormat.Meet && meetUrl.trim() !== "";
  if (isFilled && !meetUrlSchema.safeParse(meetUrl).success) {
    context.addIssue({ code: "invalid_format", format: MEET_URL_FORMAT, input: meetUrl, path: ["meetUrl"] });
  }
}

export const toMeetUrl = ({ format, meetUrl }: PlaceFormType): string | null =>
  format === LessonFormat.Meet ? meetUrl.trim() || null : null;

import type { MarkAttendanceInputType } from "@workspace/contract/lesson/lesson-outcome.schema";
import type { LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { AppEventType } from "#src/shared/event/app.event";

export type LessonStateType = { tutorId: string; status: LessonStatusType; endsAt: Date };

export type LessonOutcomeRepositoryType = {
  listEndedIds(now: Date): Promise<string[]>;
  findNextEnd(after: Date, until: Date): Promise<Date | null>;
  completeScheduledEnded(ids: string[], now: Date): Promise<string[]>;
  findForUpdate(id: string): Promise<LessonStateType | null>;
  saveStatus(id: string, status: LessonStatusType): Promise<void>;
  chargeEveryone(id: string, isCharged: boolean): Promise<void>;
  saveAttendance(attendance: MarkAttendanceInputType): Promise<"saved" | "not_participant">;
  saveSummary(id: string, summary: string | null): Promise<void>;
};

export type LessonOutcomeContextType = {
  lessons: LessonOutcomeRepositoryType;
  publish: (event: AppEventType<"lesson.completed" | "lesson.corrected">) => Promise<void>;
};

export type LessonOutcomeTransactionType = <TResult>(
  work: (context: LessonOutcomeContextType) => Promise<TResult>,
) => Promise<TResult>;

export type CompleteIfEndedType = (ids: string[], actorId: string) => Promise<void>;

import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CallLessonType } from "#src/module/call/domain/call.policy";

export type CallSessionType = { id: string; lessonId: string };

export type CallSessionRepositoryType = {
  findActive(lessonId: string): Promise<CallSessionType | null>;
  /** `false` if the lesson already has an active call. */
  start(session: CallSessionType): Promise<boolean>;
};

export type LessonPortType = {
  open(
    scope: ScopeType,
    id: string,
  ): Promise<{ lesson: CallLessonType; access: "full" | "readOnly" | "history" } | null>;
};

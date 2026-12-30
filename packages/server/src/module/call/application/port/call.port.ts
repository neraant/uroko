import type { ScopeType, WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { CallLessonType } from "#src/module/call/domain/call.policy";

export type CallSessionType = { id: string; lessonId: string };

export type CallSessionRepositoryType = {
  findActive(lessonId: string): Promise<CallSessionType | null>;
  findActiveById(id: string): Promise<CallSessionType | null>;
  listActivePossiblyJoinedBy(userId: string): Promise<CallSessionType[]>;
  /** `false` if the lesson already has an active call. */
  start(session: CallSessionType): Promise<boolean>;
};

export type CallRemovalRepositoryType = {
  has(sessionId: string, userId: string): Promise<boolean>;
  list(sessionId: string): Promise<string[]>;
  add(sessionId: string, userId: string): Promise<void>;
  delete(sessionId: string, userId: string): Promise<void>;
};

export type LessonPortType = {
  open(
    scope: Pick<ScopeType, "workspace">,
    id: string,
  ): Promise<{ lesson: CallLessonType; access: "full" | "readOnly" | "history" } | null>;
};

export type UserPortType = {
  findUsers(userIds: string[]): Promise<WorkspaceType[]>;
  isBlocked(userId: string): Promise<boolean>;
};

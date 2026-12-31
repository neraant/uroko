import type { FileDtoType, GetFileInputType } from "@workspace/contract/file/file.schema";
import type { ScopeType, WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { CallLessonType, CallSessionType } from "#src/module/call/domain/call.policy";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type CallSessionRepositoryType = {
  findActiveOrLastEnded(lessonId: string): Promise<CallSessionType | null>;
  findById(id: string): Promise<CallSessionType | null>;
  listActive(): Promise<CallSessionType[]>;
  listActivePossiblyJoinedBy(userId: string): Promise<CallSessionType[]>;
  /** `false` if the lesson already has an active call. */
  start(session: Pick<CallSessionType, "id" | "lessonId" | "startedAt" | "tutorAwaySince">): Promise<boolean>;
  markTutorLeft(id: string, awaySince: Date): Promise<boolean>;
  markTutorReturned(id: string): Promise<boolean>;
  restartTutorAbsence(id: string, awaySince: Date): Promise<void>;
  end(id: string, endedAt: Date, condition?: { ifTutorAwaySince: Date }): Promise<boolean>;
};

export type CallTransactionType = <T>(
  work: (context: { sessions: CallSessionRepositoryType; outbox: Pick<OutboxPortType, "add"> }) => Promise<T>,
) => Promise<T>;

export type CallRemovalRepositoryType = {
  has(sessionId: string, userId: string): Promise<boolean>;
  list(sessionId: string): Promise<string[]>;
  add(sessionId: string, userId: string): Promise<void>;
  delete(sessionId: string, userId: string): Promise<void>;
};

export type LessonPortType = {
  find(id: string): Promise<CallLessonType | null>;
  open(
    scope: Pick<ScopeType, "workspace">,
    id: string,
  ): Promise<{ lesson: CallLessonType; access: "full" | "readOnly" | "history" } | null>;
};

export type CallFilePortType = {
  getFile(scope: ScopeType, input: GetFileInputType): Promise<Pick<FileDtoType, "name">>;
};

export type UserPortType = {
  findUsers(userIds: string[]): Promise<WorkspaceType[]>;
  isBlocked(userId: string): Promise<boolean>;
};

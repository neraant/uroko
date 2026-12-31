import type { UserRoleType } from "@workspace/contract/auth/auth.schema";
import { type CallDtoType, type CallInputType, CallStatus } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  CallRemovalRepositoryType,
  CallSessionRepositoryType,
  LessonPortType,
} from "#src/module/call/application/port/call.port";
import { CallErrors } from "#src/module/call/domain/call.error";
import {
  type CallLessonType,
  type CallSessionType,
  getAnnouncedClosing,
  getCallStatus,
  getOpensAt,
} from "#src/module/call/domain/call.policy";

type OpenedCallType = CallDtoType & {
  lesson: CallLessonType;
  role: UserRoleType;
  session: CallSessionType | null;
};

export class GetCallUseCase {
  constructor(
    private readonly sessions: CallSessionRepositoryType,
    private readonly removals: CallRemovalRepositoryType,
    private readonly lessons: LessonPortType,
  ) {}

  async execute(scope: ScopeType, { id }: CallInputType): Promise<OpenedCallType> {
    const opened = await this.lessons.open(scope, id);
    if (opened?.access !== "full") {
      throw CallErrors.notFound();
    }

    const { lesson } = opened;
    const { role, userId } = scope.actor;
    const lastSession = await this.sessions.findActiveOrLastEnded(lesson.id);
    const session = lastSession?.endedAt ? null : lastSession;
    const isRemoved = session !== null && (await this.removals.has(session.id, userId));
    const status = getCallStatus({ lesson, role, lastSession, isRemoved, now: new Date() });
    return {
      status,
      topic: lesson.topic,
      startsAt: lesson.startsAt,
      opensAt: getOpensAt(lesson),
      closesWithoutTutorAt: session && getAnnouncedClosing(session),
      isTutor: scope.workspace.userId === lesson.tutorId,
      meetUrl: status === CallStatus.Meet ? lesson.meetUrl : null,
      lesson,
      role,
      session,
    };
  }
}

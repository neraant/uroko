import type { UserRoleType } from "@workspace/contract/auth/auth.schema";
import type { CallDtoType, CallInputType } from "@workspace/contract/call/call.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  CallRemovalRepositoryType,
  CallSessionRepositoryType,
  CallSessionType,
  LessonPortType,
} from "#src/module/call/application/port/call.port";
import { CallErrors } from "#src/module/call/domain/call.error";
import { type CallLessonType, getCallStatus, getOpensAt } from "#src/module/call/domain/call.policy";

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
    const session = await this.sessions.findActive(lesson.id);
    const isRemoved = session !== null && (await this.removals.has(session.id, userId));
    return {
      status: getCallStatus({ lesson, role, isStarted: session !== null, isRemoved, now: new Date() }),
      topic: lesson.topic,
      startsAt: lesson.startsAt,
      opensAt: getOpensAt(lesson),
      lesson,
      role,
      session,
    };
  }
}

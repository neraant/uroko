import type { LessonChatDtoType, LessonChatInputType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ChatLessonPortType, ChatRepositoryType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class GetLessonChatUseCase {
  constructor(
    private readonly chats: Pick<ChatRepositoryType, "findIdForMember">,
    private readonly lessons: ChatLessonPortType,
  ) {}

  async execute(scope: ScopeType, { id }: LessonChatInputType): Promise<LessonChatDtoType> {
    const opened = await this.lessons.open(scope, id);
    if (!opened) {
      throw ChatErrors.notFound();
    }
    return { chatId: await this.chats.findIdForMember(opened.lesson, scope.workspace.userId) };
  }
}

import {
  CallStatus,
  MATERIAL_SHOWN_EVENT,
  type MaterialShownType,
  type ShowMaterialInputType,
} from "@workspace/contract/call/call.schema";
import { FileKind, getFileType } from "@workspace/contract/file/file.type";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ModerationAccess } from "#src/module/call/application/moderation.access";
import type { CallFilePortType } from "#src/module/call/application/port/call.port";
import { CallErrors } from "#src/module/call/domain/call.error";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export class ShowMaterialUseCase {
  constructor(
    private readonly access: ModerationAccess,
    private readonly files: CallFilePortType,
    private readonly realtime: Pick<RealtimePortType, "publish">,
  ) {}

  async execute(scope: ScopeType, { id, fileId }: ShowMaterialInputType): Promise<void> {
    const { session, lesson, status } = await this.access.openAsModerator(scope, { id });
    const isInMeet = lesson.format === LessonFormat.Meet && status !== CallStatus.Cancelled;
    if (!session && !isInMeet) {
      throw CallErrors.notOpen();
    }
    const { name } = await this.files.getFile(scope, { id: fileId });
    if ((getFileType(name)?.kind ?? FileKind.Other) === FileKind.Other) {
      throw CallErrors.materialNotViewable();
    }
    const data: MaterialShownType = { fileId, shownBy: scope.actor.userId };
    await this.realtime.publish(`lesson:${id}`, { type: MATERIAL_SHOWN_EVENT, data });
  }
}

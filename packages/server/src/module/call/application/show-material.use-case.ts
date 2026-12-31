import {
  MATERIAL_SHOWN_EVENT,
  type MaterialShownType,
  type ShowMaterialInputType,
} from "@workspace/contract/call/call.schema";
import { FileKind, getFileType } from "@workspace/contract/file/file.type";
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
    if (!(await this.access.findActiveCallAsModerator(scope, { id }))) {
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

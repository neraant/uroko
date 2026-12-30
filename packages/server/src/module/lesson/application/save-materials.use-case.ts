import type { SaveLessonMaterialsInputType } from "@workspace/contract/lesson/lesson-materials.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonMaterialsTransactionType } from "#src/module/lesson/application/port/lesson-materials.port";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";
import { FileTarget } from "#src/shared/file/file.port";

export class SaveMaterialsUseCase {
  constructor(private readonly transaction: LessonMaterialsTransactionType) {}

  async execute(scope: ScopeType, { id, fileIds, ...input }: SaveLessonMaterialsInputType): Promise<void> {
    const { actor, workspace } = scope;
    await this.transaction(async ({ materials, files, publish }) => {
      const current = await materials.findOfTutorForUpdate(workspace.userId, id);
      if (!current) {
        throw LessonErrors.notFound();
      }
      const texts = { topic: input.topic || null, plan: input.plan || null };
      await materials.save(id, texts);
      await files.replaceFiles(scope, {
        target: { type: FileTarget.Lesson, id },
        spaceOwnerId: workspace.userId,
        fileIds,
      });
      if (texts.topic !== current.topic) {
        await publish({ type: "lesson.changed", actorId: actor.userId, lessonId: id });
      }
    });
  }
}

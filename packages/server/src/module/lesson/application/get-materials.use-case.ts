import type { LessonMaterialsDtoType } from "@workspace/contract/lesson/lesson-materials.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import type { LessonMaterialsRepositoryType } from "#src/module/lesson/application/port/lesson-materials.port";
import { canOpenMaterials } from "#src/module/lesson/domain/lesson-access";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";
import { type FilePortType, FileTarget } from "#src/shared/file/file.port";

export class GetMaterialsUseCase {
  constructor(
    private readonly access: Pick<LessonAccessQuery, "open">,
    private readonly materials: Pick<LessonMaterialsRepositoryType, "find">,
    private readonly files: Pick<FilePortType, "listFiles">,
  ) {}

  async execute(scope: ScopeType, { id }: { id: string }): Promise<LessonMaterialsDtoType> {
    const opened = await this.access.open(scope, id);
    const texts = canOpenMaterials(opened) ? await this.materials.find(id) : null;
    if (!opened || !texts) {
      throw LessonErrors.notFound();
    }
    const files = await this.files.listFiles(FileTarget.Lesson, [id]);
    return { ...texts, isTutor: opened.studentId === null, files: files.get(id) ?? [] };
  }
}

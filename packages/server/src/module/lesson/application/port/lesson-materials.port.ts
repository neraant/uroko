import type { FilePortType } from "#src/shared/file/file.port";
import type { AppEventType } from "#src/shared/event/app.event";

export type LessonTextsType = { topic: string | null; plan: string | null };

export type LessonMaterialsRepositoryType = {
  find(lessonId: string): Promise<LessonTextsType | null>;
  findOfTutorForUpdate(tutorId: string, lessonId: string): Promise<LessonTextsType | null>;
  save(lessonId: string, texts: LessonTextsType): Promise<void>;
};

export type LessonMaterialsContextType = {
  materials: LessonMaterialsRepositoryType;
  files: Pick<FilePortType, "replaceFiles">;
  publish: (event: AppEventType<"lesson.changed">) => Promise<void>;
};

export type LessonMaterialsTransactionType = <T>(
  work: (context: LessonMaterialsContextType) => Promise<T>,
) => Promise<T>;

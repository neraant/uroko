import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, eq } from "drizzle-orm";
import type {
  LessonMaterialsContextType,
  LessonMaterialsRepositoryType,
  LessonMaterialsTransactionType,
  LessonTextsType,
} from "#src/module/lesson/application/port/lesson-materials.port";

const { id, tutorId, topic, plan } = lessonTable;

export class LessonMaterialsDrizzleRepository implements LessonMaterialsRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async find(lessonId: string): Promise<LessonTextsType | null> {
    const [lesson] = await this.db.select({ topic, plan }).from(lessonTable).where(eq(id, lessonId));
    return lesson ?? null;
  }

  async findOfTutorForUpdate(ownerId: string, lessonId: string): Promise<LessonTextsType | null> {
    const [lesson] = await this.db
      .select({ topic, plan })
      .from(lessonTable)
      .where(and(eq(id, lessonId), eq(tutorId, ownerId)))
      .for("update");
    return lesson ?? null;
  }

  async save(lessonId: string, texts: LessonTextsType): Promise<void> {
    await this.db.update(lessonTable).set(texts).where(eq(id, lessonId));
  }
}

export const createLessonMaterialsTransaction =
  (
    db: DatabaseType,
    bind: (tx: TransactionType) => Omit<LessonMaterialsContextType, "materials">,
  ): LessonMaterialsTransactionType =>
  (work) =>
    db.transaction((tx) => work({ materials: new LessonMaterialsDrizzleRepository(tx), ...bind(tx) }));

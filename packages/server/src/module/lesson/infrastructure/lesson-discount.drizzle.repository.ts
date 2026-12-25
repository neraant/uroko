import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, eq, gte } from "drizzle-orm";
import type {
  LessonDiscountRepositoryType,
  LessonDiscountTransactionType,
  ParticipantDiscountType,
} from "#src/module/lesson/application/port/lesson-discount.port";
import type { AppEventType } from "#src/shared/event/app.event";

export type PublishCorrectionType = (tx: TransactionType, event: AppEventType<"lesson.corrected">) => Promise<void>;

class LessonDiscountDrizzleRepository implements LessonDiscountRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async lockOfTutor(lessonId: string, tutorId: string): Promise<boolean> {
    const lessons = await this.db
      .select({ id: lessonTable.id })
      .from(lessonTable)
      .where(and(eq(lessonTable.id, lessonId), eq(lessonTable.tutorId, tutorId)))
      .for("update");
    return lessons.length > 0;
  }

  async saveDiscount({ lessonId, studentId, discount }: ParticipantDiscountType): Promise<boolean> {
    const saved = await this.db
      .update(lessonParticipantTable)
      .set({ discount })
      .where(
        and(
          eq(lessonParticipantTable.lessonId, lessonId),
          eq(lessonParticipantTable.studentId, studentId),
          gte(lessonParticipantTable.price, discount),
        ),
      )
      .returning({ lessonId: lessonParticipantTable.lessonId });
    return saved.length > 0;
  }
}

export const createLessonDiscountTransaction =
  (db: DatabaseType, publish: PublishCorrectionType): LessonDiscountTransactionType =>
  (work) =>
    db.transaction((tx) =>
      work({ lessons: new LessonDiscountDrizzleRepository(tx), publish: (event) => publish(tx, event) }),
    );

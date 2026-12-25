import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { and, eq } from "drizzle-orm";
import type {
  LessonDiscountRepositoryType,
  LessonDiscountTransactionType,
  ParticipantDiscountType,
  ParticipantOfTutorType,
} from "#src/module/lesson/application/port/lesson-discount.port";
import type { AppEventType } from "#src/shared/event/app.event";

export type PublishCorrectionType = (tx: TransactionType, event: AppEventType<"lesson.corrected">) => Promise<void>;

class LessonDiscountDrizzleRepository implements LessonDiscountRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async lockLessonAndFindPrice({ tutorId, lessonId, studentId }: ParticipantOfTutorType): Promise<number | null> {
    const [lesson] = await this.db
      .select({ id: lessonTable.id })
      .from(lessonTable)
      .where(and(eq(lessonTable.id, lessonId), eq(lessonTable.tutorId, tutorId)))
      .for("update");
    if (!lesson) {
      return null;
    }
    const [row] = await this.db
      .select({ price: lessonParticipantTable.price })
      .from(lessonParticipantTable)
      .where(isParticipant(lesson.id, studentId));
    return row?.price ?? null;
  }

  async saveDiscount({ lessonId, studentId, discount }: ParticipantDiscountType): Promise<void> {
    await this.db.update(lessonParticipantTable).set({ discount }).where(isParticipant(lessonId, studentId));
  }
}

const isParticipant = (lessonId: string, studentId: string) =>
  and(eq(lessonParticipantTable.lessonId, lessonId), eq(lessonParticipantTable.studentId, studentId));

export const createLessonDiscountTransaction =
  (db: DatabaseType, publish: PublishCorrectionType): LessonDiscountTransactionType =>
  (work) =>
    db.transaction((tx) =>
      work({ lessons: new LessonDiscountDrizzleRepository(tx), publish: (event) => publish(tx, event) }),
    );

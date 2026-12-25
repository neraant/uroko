import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { CreateChargeUseCase } from "#src/module/billing/application/create-charge.use-case";
import { DeleteChargeUseCase } from "#src/module/billing/application/delete-charge.use-case";
import { ListChargesUseCase } from "#src/module/billing/application/list-charges.use-case";
import type { FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import { RecalculateLessonChargesUseCase } from "#src/module/billing/application/recalculate-lesson-charges.use-case";
import { SetLessonDiscountUseCase } from "#src/module/billing/application/set-lesson-discount.use-case";
import { UpdateChargeUseCase } from "#src/module/billing/application/update-charge.use-case";
import { ChargeDrizzleRepository } from "#src/module/billing/infrastructure/charge.drizzle.repository";
import { createBillingRouter } from "#src/module/billing/transport/billing.router";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";

type BillingDepsType = {
  db: DatabaseType;
  modules: () => { student: { api: StudentApiType }; lesson: { api: LessonApiType } };
};

export function createBillingModule({ db, modules }: BillingDepsType) {
  const charges = new ChargeDrizzleRepository(db);
  const findOwnStudent: FindOwnStudentType = async ({ workspace }, studentId) => {
    const [student] = await modules().student.api.listOfTutor(workspace.userId, [studentId]);
    return student ?? null;
  };

  async function recalculate({ lessonId }: { lessonId: string }, tx: TransactionType): Promise<void> {
    const lesson = await modules().lesson.api.bindTo(tx).find(lessonId);
    if (lesson) {
      await new RecalculateLessonChargesUseCase(new ChargeDrizzleRepository(tx)).execute(lesson);
    }
  }

  return {
    api: {},
    router: createBillingRouter({
      listCharges: new ListChargesUseCase(charges, findOwnStudent),
      createCharge: new CreateChargeUseCase(charges, findOwnStudent),
      updateCharge: new UpdateChargeUseCase(charges, findOwnStudent),
      setLessonDiscount: new SetLessonDiscountUseCase(charges, findOwnStudent, (scope, discount) =>
        modules().lesson.api.setDiscount(scope, discount),
      ),
      deleteCharge: new DeleteChargeUseCase(charges, findOwnStudent),
    }),
    events: {
      "lesson.completed": recalculate,
      "lesson.cancelled": recalculate,
      "lesson.corrected": recalculate,
      "lesson.changed": recalculate,
    },
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}

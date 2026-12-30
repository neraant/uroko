import { randomUUID } from "node:crypto";
import { type HomeworkWorkIdType, HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findWorkOfTutor } from "#src/module/homework/application/find-work-of-tutor";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class StartReviewUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, input: HomeworkWorkIdType): Promise<void> {
    await this.transaction(async (unit) => {
      const work = await findWorkOfTutor(unit, scope, input);
      const version = await unit.homework.findLatestVersion(work.id);
      if (work.status !== HomeworkWorkStatus.Submitted || !version) {
        throw HomeworkErrors.notReviewable();
      }
      if (!work.isReviewStarted) {
        await unit.homework.insertReview({
          id: randomUUID(),
          versionId: version.id,
          reviewedBy: scope.actor.userId,
        });
      }
    });
  }
}

import {
  ReviewVerdict,
  type ReviewVerdictType,
  type SaveReviewInputType,
} from "@workspace/contract/homework/homework.schema";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findWorkOfTutor } from "#src/module/homework/application/find-work-of-tutor";
import type { HomeworkTransactionType, HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import { canSubmitThemselves, isUnderReview, type HomeworkWorkType } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export class SaveReviewUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, input: SaveReviewInputType): Promise<void> {
    const { versionId, comment, grade, fileIds, verdict } = input;
    if (verdict === ReviewVerdict.NeedsChanges && comment === "") {
      throw HomeworkErrors.commentRequired();
    }

    await this.transaction(async (unit) => {
      const work = await findWorkOfTutor(unit, scope, input);
      const [current] = await unit.homework.listVersions(work.id);
      if (!isUnderReview(work) || current?.id !== versionId || !current.review) {
        throw HomeworkErrors.notReviewable();
      }

      const { id } = current.review;
      await unit.homework.updateReview({
        id,
        comment,
        grade,
        verdict,
        completedAt: verdict && new Date(),
        reviewedBy: scope.actor.userId,
      });
      await unit.files.replaceFiles(scope, {
        target: { type: FileTarget.Review, id },
        spaceOwnerId: scope.workspace.userId,
        fileIds,
      });
      if (verdict) {
        await unit.homework.updateWork({ ...work, status: verdict });
        await notifyStudent(unit, scope, work, { id, verdict, grade });
        await unit.outbox.rescheduleSweep();
      }
    });
  }
}

async function notifyStudent(
  { homework, modules, notify }: HomeworkUnitType,
  { workspace }: ScopeType,
  { homeworkId, studentId }: HomeworkWorkType,
  { id, verdict, grade }: { id: string; verdict: ReviewVerdictType; grade: string },
): Promise<void> {
  const assignment = await homework.find(homeworkId);
  const [student] = await modules.students.listOfTutor(workspace.userId, [studentId]);
  if (assignment && student?.userId && canSubmitThemselves(student)) {
    await notify({
      type: NotificationType.HomeworkReviewed,
      data: {
        homework: { id: homeworkId, title: assignment.title, tutorName: workspace.name },
        verdict,
        grade: grade || null,
      },
      userId: student.userId,
      studentId,
      uniqueKey: `homeworkReviewed:${id}`,
    });
  }
}

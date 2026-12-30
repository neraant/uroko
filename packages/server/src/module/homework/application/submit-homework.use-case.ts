import type { WorkContentInputType } from "@workspace/contract/homework/homework.schema";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  HomeworkModulesPortType,
  HomeworkTransactionType,
} from "#src/module/homework/application/port/homework.port";
import { saveWorkDraft } from "#src/module/homework/application/save-work-draft";
import { submitVersion } from "#src/module/homework/application/submit-version";
import { isLate } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export class SubmitHomeworkUseCase {
  constructor(
    private readonly transaction: HomeworkTransactionType,
    private readonly getTutors: () => HomeworkModulesPortType["tutors"],
  ) {}

  async execute(scope: ScopeType, input: WorkContentInputType): Promise<void> {
    if (input.text === "" && input.fileIds.length === 0) {
      throw HomeworkErrors.emptyWork();
    }

    await this.transaction(async (unit) => {
      const { homework, work, studentName } = await saveWorkDraft(unit, scope, input);
      const version = await submitVersion(unit, {
        workId: work.id,
        text: input.text,
        submittedBy: scope.actor.userId,
      });
      await unit.files.copyFiles({ type: FileTarget.Work, id: work.id }, { type: FileTarget.Version, id: version.id });

      const { id, title, tutorId, dueAt } = homework;
      const tutor = await this.getTutors().findWorkspace(tutorId);
      await unit.notify({
        type: NotificationType.HomeworkSubmitted,
        data: {
          homework: { id, title, tutorName: tutor?.name ?? "" },
          workId: work.id,
          studentName,
          isLate: isLate(version, dueAt),
        },
        userId: tutorId,
        studentId: work.studentId,
        uniqueKey: `homeworkSubmitted:${version.id}`,
      });
    });
  }
}

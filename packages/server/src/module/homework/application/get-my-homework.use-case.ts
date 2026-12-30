import type {
  GivenHomeworkDtoType,
  HomeworkIdType,
  WorkContentDtoType,
} from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { readVersions } from "#src/module/homework/application/read-versions";
import { toGivenListItem } from "#src/module/homework/application/mapper/given-homework.mapper";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import {
  canWithdraw,
  type HomeworkWorkType,
  isEditable,
  isMarkedByTutor,
} from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget, type FileTargetNameType } from "#src/shared/file/file.port";

export class GetMyHomeworkUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdType): Promise<GivenHomeworkDtoType> {
    const { students, tutors } = this.getModules();
    const cards = await students.listOfUser(workspace.userId);
    const given = await this.homework.findGiven(
      id,
      cards.map((card) => card.id),
    );
    if (!given) {
      throw HomeworkErrors.notFound();
    }

    const { homework, work } = given;
    const versions = await readVersions(this.homework, this.getModules().files, given);
    const { description, links, changedAt, tutorId } = homework;
    const tutor = await tutors.findWorkspace(tutorId);
    const isActive = cards.some((card) => card.id === work.studentId && card.access === "active");
    return {
      ...toGivenListItem(given, tutor?.name ?? ""),
      description,
      links,
      files: await this.listFiles(FileTarget.Homework, id),
      changedAt: changedAt && changedAt > work.createdAt ? changedAt : null,
      draft: isActive && isEditable(work) ? await this.readDraft(work.id) : null,
      submission: isEditable(work) ? null : await this.readSubmission(work),
      reviewedVersions: versions.filter(({ review }) => review?.verdict),
      canWithdraw: isActive && canWithdraw(work),
    };
  }

  private async readDraft(workId: string): Promise<WorkContentDtoType> {
    return {
      text: await this.homework.findDraftText(workId),
      files: await this.listFiles(FileTarget.Work, workId),
    };
  }

  private async readSubmission({ id }: HomeworkWorkType): Promise<GivenHomeworkDtoType["submission"]> {
    const version = await this.homework.findLatestVersion(id);
    return (
      version && {
        text: version.text ?? "",
        files: await this.listFiles(FileTarget.Version, version.id),
        isMarkedByTutor: isMarkedByTutor(version),
      }
    );
  }

  private async listFiles(type: FileTargetNameType, id: string): Promise<GivenHomeworkDtoType["files"]> {
    return (await this.getModules().files.listFiles(type, [id])).get(id) ?? [];
  }
}

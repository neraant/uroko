import type { WorkVersionDtoType } from "@workspace/contract/homework/homework.schema";
import type {
  GivenHomeworkType,
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { isLate, isMarkedByTutor } from "#src/module/homework/domain/homework.entity";
import { FileTarget } from "#src/shared/file/file.port";

export async function readVersions(
  repository: HomeworkRepositoryType,
  files: HomeworkModulesPortType["files"],
  { homework, work }: GivenHomeworkType,
): Promise<WorkVersionDtoType[]> {
  const versions = await repository.listVersions(work.id);
  const [versionFiles, reviewFiles] = await Promise.all([
    files.listFiles(
      FileTarget.Version,
      versions.map(({ id }) => id),
    ),
    files.listFiles(
      FileTarget.Review,
      versions.flatMap(({ review }) => review?.id ?? []),
    ),
  ]);

  return versions.map((version) => {
    const { id, number, text, submittedAt, review } = version;
    return {
      id,
      number,
      text: text ?? "",
      files: versionFiles.get(id) ?? [],
      isMarkedByTutor: isMarkedByTutor(version),
      submittedAt,
      isLate: isLate(version, homework.dueAt),
      review: review && {
        comment: review.comment,
        grade: review.grade,
        files: reviewFiles.get(review.id) ?? [],
        verdict: review.verdict,
        completedAt: review.completedAt,
      },
    };
  });
}

import type { GivenHomeworkType, HomeworkModulesPortType } from "#src/module/homework/application/port/homework.port";

export async function readTutorNames(
  tutors: HomeworkModulesPortType["tutors"],
  given: Pick<GivenHomeworkType, "homework">[],
): Promise<Map<string, string>> {
  const tutorIds = [...new Set(given.map(({ homework }) => homework.tutorId))];
  return new Map(
    await Promise.all(tutorIds.map(async (id) => [id, (await tutors.findWorkspace(id))?.name ?? ""] as const)),
  );
}

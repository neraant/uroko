import type { StudentDtoType } from "@workspace/contract/student/student.schema";
import type { StudentType } from "#src/module/student/domain/student.entity";

export function toStudentDto({
  tutorId: _tutorId,
  userId: _userId,
  disconnectedAt: _disconnectedAt,
  ...dto
}: StudentType): StudentDtoType {
  return dto;
}

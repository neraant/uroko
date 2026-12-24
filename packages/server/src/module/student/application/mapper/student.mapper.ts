import type { StudentDtoType } from "@workspace/contract/student/student.schema";
import {
  getRelationState,
  type StudentRelationType,
  type StudentType,
} from "#src/module/student/domain/student.entity";

export function toStudentDto({
  tutorId: _tutorId,
  userId: _userId,
  disconnectedAt: _disconnectedAt,
  ...dto
}: StudentType): StudentDtoType {
  return dto;
}

export function toStudentRelation(student: StudentType): StudentRelationType {
  const { id, tutorId, userId, name, lessonPrice, currency } = student;
  return { studentId: id, tutorId, userId, name, lessonPrice, currency, state: getRelationState(student) };
}

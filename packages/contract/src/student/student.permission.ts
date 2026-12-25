import type { ScopeType } from "#src/shared/scope.schema";

export const canEditStudent = ({ workspace }: ScopeType, student: { tutorId: string }): boolean =>
  workspace.userId === student.tutorId;

import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { NotFoundError } from "#src/shared/error/app.error";

export const StudentErrors = {
  notFound: () => new NotFoundError(StudentErrorCode.NotFound, "Student not found"),
};

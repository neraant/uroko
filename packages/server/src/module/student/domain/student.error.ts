import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { ConflictError, NotFoundError } from "#src/shared/error/app.error";

export const StudentErrors = {
  notFound: () => new NotFoundError(StudentErrorCode.NotFound, "Student not found"),
  currencyLocked: () =>
    new ConflictError(StudentErrorCode.CurrencyLocked, "The student already has charges or payments in this currency"),
};

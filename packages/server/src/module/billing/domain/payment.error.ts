import { PaymentErrorCode } from "@workspace/contract/billing/payment.error-code";
import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { NotFoundError } from "#src/shared/error/app.error";

export const PaymentErrors = {
  notFound: () => new NotFoundError(PaymentErrorCode.NotFound, "Payment not found"),
  lessonNotFound: () => new NotFoundError(PaymentErrorCode.LessonNotFound, "Lesson not found"),
  studentNotFound: () => new NotFoundError(StudentErrorCode.NotFound, "Student not found"),
};

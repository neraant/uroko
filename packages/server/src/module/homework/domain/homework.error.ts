import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import { ConflictError, NotFoundError } from "#src/shared/error/app.error";

export const HomeworkErrors = {
  notFound: () => new NotFoundError(HomeworkErrorCode.NotFound, "Homework not found"),
  hasSubmissions: () => new ConflictError(HomeworkErrorCode.HasSubmissions, "Students have already submitted work"),
};

import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";
import { ConflictError, NotFoundError } from "#src/shared/error/app.error";

export const ExampleErrors = {
  notFound: () => new NotFoundError(ExampleErrorCode.NotFound, "Example not found"),
  titleTaken: () => new ConflictError(ExampleErrorCode.TitleTaken, "You already have an example with this title"),
};

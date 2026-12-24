import { type InferClientErrorUnion, isDefinedError } from "@orpc/client";
import type { AppClientType } from "@workspace/contract/app.contract";
import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";

export function isTitleTaken(error: InferClientErrorUnion<AppClientType["example"]>): boolean {
  return isDefinedError(error) && error.data.code === ExampleErrorCode.TitleTaken;
}

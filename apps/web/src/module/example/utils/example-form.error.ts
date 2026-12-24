import { type InferClientErrorUnion, isDefinedError } from "@orpc/client";
import type { AppClientType } from "@workspace/contract/app.contract";
import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";
import type { z } from "zod";
import { exampleErrorTexts, exampleTexts } from "@/module/example/const/texts.const";
import { toErrorMessage } from "@/shared/error/error.message";

export const toExampleIssueText: z.core.$ZodErrorMap = (issue) =>
  issue.code === "too_big"
    ? exampleTexts.validation.titleTooLong(issue.maximum)
    : exampleTexts.validation.titleRequired;

export function toExampleFormError(error: InferClientErrorUnion<AppClientType["example"]>) {
  const isTitleTaken = isDefinedError(error) && error.data.code === ExampleErrorCode.TitleTaken;
  const field = isTitleTaken ? "title" : "root";

  return [field, { message: toErrorMessage(error, exampleErrorTexts) }] as const;
}

import { ORPCError } from "@orpc/client";
import { texts } from "@/shared/texts.const";

type CodeTextsType = Readonly<Record<string, string>>;

const transportTexts: CodeTextsType = texts.error.codes;

export function toErrorMessage(error: unknown, domainTexts: CodeTextsType = {}): string {
  if (!(error instanceof ORPCError)) {
    return texts.error.generic;
  }

  const { code, data } = error as ORPCError<string, { code?: string } | undefined>;
  return domainTexts[data?.code ?? ""] ?? transportTexts[code] ?? texts.error.generic;
}

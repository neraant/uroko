import { authTexts } from "@/module/auth/const/texts.const";
import { texts } from "@/shared/texts.const";

const codeTexts: Readonly<Record<string, string>> = authTexts.errors;

export function toAuthErrorMessage(error: { code?: string }): string {
  return codeTexts[error.code ?? ""] ?? texts.error.generic;
}

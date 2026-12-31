import { MEET_URL_FORMAT } from "@workspace/contract/lesson/lesson.schema";
import { useTranslations } from "next-intl";
import type { z } from "zod";

export function useIssueText(): z.core.$ZodErrorMap {
  const t = useTranslations("common.validation");

  return (issue) => {
    if (issue.input === null || issue.input === undefined) {
      return t("required");
    }
    if (issue.code === "too_small" && issue.origin === "string") {
      return issue.minimum === 1 ? t("required") : t("tooShort", { minimum: Number(issue.minimum) });
    }
    if (issue.code === "too_big" && issue.origin === "string") {
      return t("tooLong", { maximum: Number(issue.maximum) });
    }
    if (issue.code === "invalid_format" && issue.format === "email") {
      return t("email");
    }
    if (issue.code === "invalid_format" && issue.format === MEET_URL_FORMAT) {
      return t("meetUrl");
    }
    if (issue.code === "invalid_format" && issue.format === "url") {
      return t("url");
    }
    if (issue.code === "invalid_type" && (issue.input === null || issue.input === undefined)) {
      return t("required");
    }
    return t("invalid");
  };
}

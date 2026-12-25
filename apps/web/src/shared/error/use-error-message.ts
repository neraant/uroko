import { useMessages, useTranslations } from "next-intl";

const SECONDS_IN_MINUTE = 60;

type CodedErrorType = { code?: unknown; retryAfter?: unknown; status?: unknown; data?: { code?: unknown } | null };

export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations("common.error");
  const texts = new Map(
    Object.values(useMessages()).flatMap((module) => ("errors" in module ? Object.entries(module.errors) : [])),
  );

  return (error) => {
    const { code, data, status, retryAfter } = (error ?? {}) as CodedErrorType;
    if (status === 429) {
      const seconds = Number(retryAfter);
      if (!(seconds > 0)) {
        return t("tooManyRequests");
      }
      return seconds < SECONDS_IN_MINUTE
        ? t("retryInSeconds", { count: seconds })
        : t("retryInMinutes", { count: Math.ceil(seconds / SECONDS_IN_MINUTE) });
    }
    return texts.get(String(data?.code)) ?? texts.get(String(code)) ?? t("generic");
  };
}

import { useMessages, useTranslations } from "next-intl";

type CodedErrorType = { code?: unknown; status?: unknown; data?: { code?: unknown } | null };

export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations("common.error");
  const texts = new Map(
    Object.values(useMessages()).flatMap((module) => ("errors" in module ? Object.entries(module.errors) : [])),
  );

  return (error) => {
    const { code, data, status } = (error ?? {}) as CodedErrorType;
    if (status === 429) {
      return t("tooManyRequests");
    }
    return texts.get(String(data?.code)) ?? texts.get(String(code)) ?? t("generic");
  };
}

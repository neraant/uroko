import { useSuspenseQueries } from "@tanstack/react-query";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { useTranslations } from "next-intl";
import { toAudienceKey } from "@/shared/audience/audience.key";
import { orpc } from "@/shared/orpc/orpc.client";

export type AudienceOptionType = {
  value: string;
  label: string;
  description: string;
  lessonPrice: number | null;
  currency: CurrencyType;
};

export function useAudienceOptions(): AudienceOptionType[] {
  const t = useTranslations("common.audience");
  const [students, groups] = useSuspenseQueries({
    queries: [orpc.student.options.queryOptions(), orpc.group.options.queryOptions()],
  });

  return [
    ...groups.data.map(({ id, name, lessonPrice, currency }) => ({
      value: toAudienceKey("group", id),
      label: name,
      description: t("group"),
      lessonPrice,
      currency,
    })),
    ...students.data.map(({ id, name, lessonPrice, currency }) => ({
      value: toAudienceKey("student", id),
      label: name,
      description: t("student"),
      lessonPrice,
      currency,
    })),
  ];
}

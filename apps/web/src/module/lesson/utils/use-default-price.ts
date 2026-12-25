import { useSuspenseQuery } from "@tanstack/react-query";
import type { AudienceOptionType } from "@/shared/audience/use-audience-options";
import { orpc } from "@/shared/orpc/orpc.client";

export function useDefaultPrice(): (option: AudienceOptionType | null) => number | null {
  const { data: defaults } = useSuspenseQuery(orpc.lesson.defaults.queryOptions());

  return (option) => {
    const tutorPrice = option && option.currency === defaults.price?.currency ? defaults.price.amount : null;
    return option?.lessonPrice ?? tutorPrice;
  };
}

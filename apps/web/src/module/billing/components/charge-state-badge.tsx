import type { ChargeStateType } from "@workspace/contract/billing/account.schema";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

const VARIANTS: Record<ChargeStateType, ComponentProps<typeof Badge>["variant"]> = {
  paid: "success",
  partly_paid: "warning",
  unpaid: "destructive",
};

export function ChargeStateBadge({ state }: { state: ChargeStateType }) {
  const t = useTranslations("billing.account.states");

  return <Badge variant={VARIANTS[state]}>{t(state)}</Badge>;
}

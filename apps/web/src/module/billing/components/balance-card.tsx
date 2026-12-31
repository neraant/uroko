import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { getBalanceKind } from "@/module/billing/utils/balance-kind";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";

type BalanceCardProps = {
  balance: number;
  currency: CurrencyType;
  actions?: ReactNode;
};

export function BalanceCard({ balance, currency, actions }: BalanceCardProps) {
  const t = useTranslations("billing.balance");
  const { money } = useBillingFormat();
  const kind = getBalanceKind(balance);

  return (
    <Card>
      <Row justify="between">
        <div>
          <Typography variant="text-sm" color="muted">
            {t(kind)}
          </Typography>
          <Typography variant="heading-md" as="p" color={kind === "debt" ? "destructive" : "default"}>
            {money(Math.abs(balance), currency)}
          </Typography>
        </div>
        {actions && <Row gap="sm">{actions}</Row>}
      </Row>
    </Card>
  );
}

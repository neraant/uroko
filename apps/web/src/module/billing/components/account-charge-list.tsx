import type { AccountChargeType } from "@workspace/contract/billing/account.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { ChargeStateBadge } from "@/module/billing/components/charge-state-badge";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { routes } from "@/shared/routes.const";

type AccountChargeListProps = {
  charges: AccountChargeType[];
};

export function AccountChargeList({ charges }: AccountChargeListProps) {
  const t = useTranslations("billing.account");
  const format = useFormatter();
  const { money } = useBillingFormat();

  return (
    <Column as="ul" gap="sm">
      {charges.map(({ id, kind, lessonId, description, due, covered, discount, currency, state, chargedAt }) => (
        <Card as="li" key={id}>
          <Row justify="between" align="start">
            <Column gap="xs" minWidth="0">
              <Typography variant="label" as="h3" className="break-words">
                {lessonId ? (
                  <Link href={`${routes.lessons}/${lessonId}`} className="rounded-sm underline focus-ring">
                    {t("kinds.lesson")}
                  </Link>
                ) : (
                  (description ?? t(`kinds.${kind}`))
                )}
              </Typography>
              <Typography variant="text-sm" color="muted">
                {format.dateTime(chargedAt, "date")}
              </Typography>
              {discount > 0 && (
                <Typography variant="text-sm" color="muted">
                  {t("discount", { amount: money(discount, currency) })}
                </Typography>
              )}
            </Column>
            <Column gap="xs" align="end">
              <Typography variant="label" as="p">
                {money(due, currency)}
              </Typography>
              <ChargeStateBadge state={state} />
              {state === "partly_paid" && (
                <Typography variant="text-sm" color="muted">
                  {t("covered", { covered: money(covered, currency), due: money(due, currency) })}
                </Typography>
              )}
            </Column>
          </Row>
        </Card>
      ))}
    </Column>
  );
}

"use client";

import { type ChargeDtoType, ChargeKind } from "@workspace/contract/billing/charge.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ChargeDialog } from "@/module/billing/components/charge-dialog";
import { ChargeDiscountDialog } from "@/module/billing/components/charge-discount-dialog";
import { DeleteChargeDialog } from "@/module/billing/components/delete-charge-dialog";
import { formatMoney } from "@workspace/contract/shared/money.format";

type ChargeItemProps = {
  charge: ChargeDtoType;
};

export function ChargeItem({ charge }: ChargeItemProps) {
  const t = useTranslations("billing.charge");
  const format = useFormatter();
  const locale = useLocale();
  const { kind, description, amount, discount, currency, chargedAt } = charge;
  const toMoney = (minorUnits: number) => formatMoney(minorUnits, currency, locale);

  return (
    <Card as="li">
      <Row justify="between" align="start">
        <Column gap="xs" minWidth="0">
          <Card.Title as="h3" className="break-words">
            {description ?? t(`kind.${kind}`)}
          </Card.Title>
          <Card.Description>{format.dateTime(chargedAt, "date")}</Card.Description>
        </Column>
        <Column gap="xs" align="end">
          <Typography as="p" variant="label">
            {toMoney(amount - discount)}
          </Typography>
          {discount > 0 && (
            <Card.Description>
              {t("withDiscount", { amount: toMoney(amount), discount: toMoney(discount) })}
            </Card.Description>
          )}
        </Column>
      </Row>
      {kind === ChargeKind.Manual && (
        <Row gap="sm">
          <ChargeDialog charge={charge} variant="outline" />
          <DeleteChargeDialog charge={charge} />
        </Row>
      )}
      {kind === ChargeKind.Lesson && (
        <Row gap="sm">
          <ChargeDiscountDialog charge={charge} />
        </Row>
      )}
    </Card>
  );
}

import type { PaymentDtoType } from "@workspace/contract/billing/payment.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { PaymentActions } from "@/module/billing/components/payment-actions";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";

type PaymentListProps = {
  studentId: string;
  payments: PaymentDtoType[];
  canEdit: boolean;
};

export function PaymentList({ studentId, payments, canEdit }: PaymentListProps) {
  const t = useTranslations("billing.payment");
  const { money, day } = useBillingFormat();

  return (
    <Column as="ul" gap="sm">
      {payments.map((payment) => (
        <Card as="li" key={payment.id}>
          <Row justify="between" align="start" wrap={false}>
            <Column gap="xs" minWidth="0">
              <Typography variant="label" as="h3">
                {money(payment.amount, payment.currency)}
              </Typography>
              <Typography variant="text-sm" color="muted">
                {day(payment.paidOn)} · {t(`methods.${payment.method}`)}
              </Typography>
              {payment.comment && (
                <Typography variant="text-sm" className="break-words whitespace-pre-line">
                  {payment.comment}
                </Typography>
              )}
            </Column>
            {canEdit && <PaymentActions studentId={studentId} payment={payment} />}
          </Row>
        </Card>
      ))}
    </Column>
  );
}

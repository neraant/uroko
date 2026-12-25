"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { type PropsWithChildren, type ReactNode, use } from "react";
import { browser } from "react-dom";
import { AccountActions } from "@/module/billing/components/account-actions";
import { AccountChargeList } from "@/module/billing/components/account-charge-list";
import { BalanceCard } from "@/module/billing/components/balance-card";
import { ChargeDialog } from "@/module/billing/components/charge-dialog";
import { PaymentList } from "@/module/billing/components/payment-list";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;

type AccountProps = {
  studentId: string;
  canEdit?: boolean;
};

export function Account({ studentId, canEdit = false }: AccountProps) {
  use(browser());
  const t = useTranslations("billing.account");
  const { data } = useSuspenseQuery(orpc.billing.getAccount.queryOptions({ input: { id: studentId } }));
  const { balance, currency, charges, payments } = data;

  return (
    <Column gap="xl">
      <BalanceCard
        balance={balance}
        currency={currency}
        actions={canEdit && <AccountActions studentId={studentId} currency={currency} />}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title={t("charges")}
          empty={charges.length === 0 && t("noCharges")}
          action={canEdit && <ChargeDialog studentId={studentId} />}
        >
          <AccountChargeList charges={charges} canEdit={canEdit} />
        </Section>
        <Section title={t("payments")} empty={payments.length === 0 && t("noPayments")}>
          <PaymentList studentId={studentId} payments={payments} canEdit={canEdit} />
        </Section>
      </div>
    </Column>
  );
}

type SectionProps = PropsWithChildren<{
  title: string;
  empty: string | false;
  action?: ReactNode;
}>;

function Section({ title, empty, action, children }: SectionProps) {
  return (
    <Column as="section" minWidth="0">
      <Row justify="between">
        <Typography variant="heading-sm" as="h2">
          {title}
        </Typography>
        {action}
      </Row>
      {empty ? (
        <Typography variant="text-sm" color="muted">
          {empty}
        </Typography>
      ) : (
        children
      )}
    </Column>
  );
}

function AccountSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-8 w-40" />
        </Card>
      ))}
    </Column>
  );
}

Account.Skeleton = AccountSkeleton;

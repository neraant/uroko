"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { PaymentsIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { PaymentOverview } from "@/module/billing/components/payment-overview";
import { Account } from "@/module/billing/components/account";
import { orpc } from "@/shared/orpc/orpc.client";

export function MyAccounts() {
  use(browser());
  const t = useTranslations("billing");
  const { data: me } = useSuspenseQuery(orpc.auth.me.queryOptions());

  if (me.workspace.role === "tutor") {
    return <PaymentOverview />;
  }
  if (me.workspace.role !== "student") {
    return <NoAccounts />;
  }
  return <StudentAccounts label={(name) => t("balance.withTutor", { name })} />;
}

function StudentAccounts({ label }: { label: (tutorName: string) => string }) {
  const { data: accounts } = useSuspenseQuery(orpc.billing.listAccounts.queryOptions());

  if (accounts.length === 0) {
    return <NoAccounts />;
  }
  return (
    <Column className="gap-10">
      {accounts.map(({ studentId, tutorName }) => (
        <Column key={studentId}>
          <Typography variant="heading-sm" as="h2">
            {label(tutorName)}
          </Typography>
          <Account studentId={studentId} />
        </Column>
      ))}
    </Column>
  );
}

function NoAccounts() {
  const t = useTranslations("billing.page.empty");

  return <EmptyState illustration={<PaymentsIllustration />} title={t("title")} description={t("description")} />;
}

MyAccounts.Skeleton = Account.Skeleton;

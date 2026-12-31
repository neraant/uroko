"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { getBalanceKind } from "@/module/billing/utils/balance-kind";
import { useBillingFormat } from "@/module/billing/utils/use-billing-format";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

export function MyBalances() {
  use(browser());
  const t = useTranslations("billing.balance");
  const { money } = useBillingFormat();
  const { data: accounts } = useSuspenseQuery(orpc.billing.listAccounts.queryOptions());

  if (accounts.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    );
  }
  return (
    <>
      <Column as="ul" gap="sm">
        {accounts.map(({ studentId, tutorName, currency, balance }) => {
          const kind = getBalanceKind(balance);
          return (
            <Row key={studentId} as="li" justify="between" gap="sm">
              <Typography variant="text-sm" className="min-w-0 break-words">
                {tutorName}
              </Typography>
              <Row gap="sm">
                <Typography variant="text-sm" color="muted">
                  {t(kind)}
                </Typography>
                <Typography variant="label" color={kind === "debt" ? "destructive" : "default"}>
                  {money(Math.abs(balance), currency)}
                </Typography>
              </Row>
            </Row>
          );
        })}
      </Column>
      <Link href={routes.payments} className={cn(buttonVariants({ variant: "outline" }), "self-start")}>
        {t("open")}
      </Link>
    </>
  );
}

function MyBalancesSkeleton() {
  return <Skeleton className="h-16 w-full" aria-hidden />;
}

MyBalances.Skeleton = MyBalancesSkeleton;

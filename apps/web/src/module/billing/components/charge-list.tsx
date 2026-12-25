"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { PaymentsIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { ChargeDialog } from "@/module/billing/components/charge-dialog";
import { ChargeItem } from "@/module/billing/components/charge-item";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;

type ChargeListProps = {
  studentId: string;
};

export function ChargeList({ studentId }: ChargeListProps) {
  use(browser());
  const t = useTranslations("billing.charge");
  const { data: charges } = useSuspenseQuery(orpc.billing.charge.list.queryOptions({ input: { studentId } }));

  return (
    <Column>
      <Row justify="between">
        <Typography as="h2" variant="heading-sm">
          {t("list.title")}
        </Typography>
        <ChargeDialog studentId={studentId} />
      </Row>
      {charges.length === 0 ? (
        <EmptyState
          illustration={<PaymentsIllustration />}
          title={t("list.empty.title")}
          description={t("list.empty.description")}
        />
      ) : (
        <Column as="ul" gap="sm">
          {charges.map((charge) => (
            <ChargeItem key={charge.id} charge={charge} />
          ))}
        </Column>
      )}
    </Column>
  );
}

function ChargeListSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-24" />
        </Card>
      ))}
    </Column>
  );
}

ChargeList.Skeleton = ChargeListSkeleton;

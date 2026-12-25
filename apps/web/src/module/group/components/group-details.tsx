"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, use } from "react";
import { browser } from "react-dom";
import { AddMemberDialog } from "@/module/group/components/add-member-dialog";
import { EditGroupDialog } from "@/module/group/components/edit-group-dialog";
import { MemberItem } from "@/module/group/components/member-item";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;

type GroupDetailsProps = {
  id: string;
  newLesson: ReactNode;
};

export function GroupDetails({ id, newLesson }: GroupDetailsProps) {
  use(browser());
  const t = useTranslations("group");
  const locale = useLocale();
  const { data: group } = useSuspenseQuery(orpc.group.get.queryOptions({ input: { id } }));

  return (
    <PageContainer
      title={group.name}
      description={group.subject ?? undefined}
      actions={<EditGroupDialog group={group} />}
    >
      {newLesson}
      <Card>
        <Card.Description>{t("card.price")}</Card.Description>
        <Typography variant="heading-sm" as="p">
          {formatMoney(group.lessonPrice, group.currency, locale)}
        </Typography>
      </Card>
      <Column>
        <Row justify="between">
          <Typography as="h2" variant="heading-sm">
            {t("members.title")}
          </Typography>
          <AddMemberDialog group={group} />
        </Row>
        {group.members.length === 0 ? (
          <Typography variant="text-sm" color="muted">
            {t("members.empty")}
          </Typography>
        ) : (
          <Column as="ul" gap="sm">
            {group.members.map((member) => (
              <MemberItem key={member.studentId} group={group} member={member} />
            ))}
          </Column>
        )}
      </Column>
    </PageContainer>
  );
}

function GroupDetailsSkeleton() {
  return (
    <Column gap="xl" aria-hidden>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-24 w-full" />
      <Column gap="sm">
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} className="h-16 w-full" />
        ))}
      </Column>
    </Column>
  );
}

GroupDetails.Skeleton = GroupDetailsSkeleton;

"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import { type ComponentProps, use } from "react";
import { browser } from "react-dom";
import { HomeworkActions } from "@/module/homework/components/homework-actions";
import { orpc } from "@/shared/orpc/orpc.client";

const viewVariants: Record<HomeworkViewType, ComponentProps<typeof Badge>["variant"]> = {
  [HomeworkView.Assigned]: "success",
  [HomeworkView.Draft]: "warning",
  [HomeworkView.Template]: "info",
};

type HomeworkDetailsProps = {
  id: string;
};

export function HomeworkDetails({ id }: HomeworkDetailsProps) {
  use(browser());
  const t = useTranslations("homework");
  const format = useFormatter();
  const { data: homework } = useSuspenseQuery(orpc.homework.get.queryOptions({ input: { id } }));

  return (
    <PageContainer title={homework.title}>
      <Row gap="sm">
        <Badge variant={viewVariants[homework.view]}>{t(`card.view.${homework.view}`)}</Badge>
        {homework.dueAt && (
          <Badge variant="outline">{t("list.due", { date: format.dateTime(homework.dueAt, "dateTime") })}</Badge>
        )}
      </Row>
      {(homework.description || homework.links.length > 0) && (
        <Card gap="lg">
          {homework.description && (
            <Typography className="break-words whitespace-pre-wrap">{homework.description}</Typography>
          )}
          {homework.links.length > 0 && (
            <Column gap="xs">
              <Card.Title as="h2">{t("card.links")}</Card.Title>
              <Column as="ul" gap="xs">
                {homework.links.map((link, index) => (
                  <li key={index}>
                    <a
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-primary underline-offset-4 focus-ring hover:underline"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </Column>
            </Column>
          )}
        </Card>
      )}
      <Row gap="sm">
        <HomeworkActions homework={homework} />
      </Row>
    </PageContainer>
  );
}

function HomeworkDetailsSkeleton() {
  return (
    <Column gap="xl" aria-hidden>
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </Column>
  );
}

HomeworkDetails.Skeleton = HomeworkDetailsSkeleton;

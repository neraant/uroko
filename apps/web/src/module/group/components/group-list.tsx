"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { StudentsIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const SKELETON_ROWS = 3;

export function GroupList() {
  use(browser());
  const t = useTranslations("group.list");
  const locale = useLocale();
  const toErrorMessage = useErrorMessage();
  const list = useSuspenseInfiniteQuery(
    orpc.group.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const groups = list.data.pages.flatMap((page) => page.items);

  if (groups.length === 0) {
    return (
      <EmptyState
        illustration={<StudentsIllustration />}
        title={t("empty.title")}
        description={t("empty.description")}
      />
    );
  }

  return (
    <Column>
      <Column as="ul" gap="sm">
        {groups.map((group) => (
          <Card key={group.id} as="li" className="relative transition-colors hover:bg-muted">
            <Row justify="between">
              <Column gap="xs" minWidth="0">
                <Link
                  href={`${routes.groups}/${group.id}`}
                  className="font-semibold break-words focus-ring after:absolute after:inset-0"
                >
                  {group.name}
                </Link>
                {group.subject && <Card.Description>{group.subject}</Card.Description>}
              </Column>
              <Column gap="xs">
                <Card.Description>{t("members", { count: group.memberCount })}</Card.Description>
                <Card.Description>
                  {t("pricePerLesson", { price: formatMoney(group.lessonPrice, group.currency, locale) })}
                </Card.Description>
              </Column>
            </Row>
          </Card>
        ))}
      </Column>
      {list.isError && (
        <>
          <FormError>{toErrorMessage(list.error)}</FormError>
          <Button
            variant="outline"
            className="self-center"
            disabled={list.isFetching}
            onClick={() => (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
          >
            {t("retry")}
          </Button>
        </>
      )}
      {list.hasNextPage && !list.isError && (
        <Button
          variant="outline"
          className="self-center"
          disabled={list.isFetching}
          onClick={() => list.fetchNextPage()}
        >
          {t("loadMore")}
        </Button>
      )}
    </Column>
  );
}

function GroupListSkeleton() {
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

GroupList.Skeleton = GroupListSkeleton;

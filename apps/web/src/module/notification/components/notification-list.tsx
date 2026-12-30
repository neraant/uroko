"use client";

import { useMutation, useQueryClient, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { NotificationsIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { NotificationItem } from "@/module/notification/components/notification-item";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 4;

type NotificationListProps = {
  onOpenItem: () => void;
};

export function NotificationList({ onOpenItem }: NotificationListProps) {
  use(browser());
  const t = useTranslations("notification.center");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const list = useSuspenseInfiniteQuery(
    orpc.notification.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
      staleTime: 0,
    }),
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.notification.key() });
  const { mutate: markRead } = useMutation(orpc.notification.markRead.mutationOptions({ onSettled: refresh }));
  const { mutate: markAllRead, isPending: isMarkingAll } = useMutation(
    orpc.notification.markAllRead.mutationOptions({
      onSuccess: refresh,
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
    }),
  );
  const notifications = list.data.pages.flatMap((page) => page.items);
  const [newest] = notifications;

  if (!newest) {
    return (
      <EmptyState
        illustration={<NotificationsIllustration />}
        title={t("empty.title")}
        titleAs="h3"
        description={t("empty.description")}
      />
    );
  }
  return (
    <Column gap="sm">
      {notifications.some(({ isRead }) => !isRead) && (
        <Button
          variant="ghost"
          size="sm"
          className="self-end"
          disabled={isMarkingAll}
          onClick={() => markAllRead({ until: newest.createdAt })}
        >
          {t("markAllRead")}
        </Button>
      )}
      <Column as="ul" gap="sm">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onOpen={() => {
              if (!notification.isRead) {
                markRead({ id: notification.id });
              }
              onOpenItem();
            }}
          />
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

function NotificationListSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-10 w-full" />
        </Card>
      ))}
    </Column>
  );
}

NotificationList.Skeleton = NotificationListSkeleton;

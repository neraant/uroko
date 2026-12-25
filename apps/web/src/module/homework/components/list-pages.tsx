import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { useTranslations } from "next-intl";
import type { PropsWithChildren } from "react";
import { useErrorMessage } from "@/shared/error/use-error-message";

type ListPagesProps = PropsWithChildren<{
  list: {
    isError: boolean;
    error: unknown;
    isFetching: boolean;
    isFetchNextPageError: boolean;
    hasNextPage: boolean;
    fetchNextPage: () => unknown;
    refetch: () => unknown;
  };
}>;

export function ListPages({ list, children }: ListPagesProps) {
  const t = useTranslations("homework.list");
  const toErrorMessage = useErrorMessage();

  return (
    <Column>
      <Column as="ul" gap="sm">
        {children}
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

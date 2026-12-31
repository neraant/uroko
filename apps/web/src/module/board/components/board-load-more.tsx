import type { UseSuspenseInfiniteQueryResult } from "@tanstack/react-query";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";

type BoardLoadMoreProps = {
  list: Pick<
    UseSuspenseInfiniteQueryResult,
    "error" | "isError" | "isFetching" | "isFetchNextPageError" | "hasNextPage"
  > & { fetchNextPage: () => unknown; refetch: () => unknown };
};

export function BoardLoadMore({ list }: BoardLoadMoreProps) {
  const t = useTranslations("board.library");
  const toErrorMessage = useErrorMessage();

  return (
    <>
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
    </>
  );
}

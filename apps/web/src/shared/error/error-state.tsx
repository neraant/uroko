"use client";

import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { CalmTone } from "@workspace/design-system/components/layout/calm-tone";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

export type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};

type ErrorStateProps = ErrorPageProps &
  Pick<ComponentProps<typeof CalmTone>, "as" | "className"> &
  Pick<ComponentProps<typeof EmptyState>, "titleAs">;

export function ErrorState({ error, retry, titleAs = "h1", ...props }: ErrorStateProps) {
  const t = useTranslations("common.error");
  const toErrorMessage = useErrorMessage();
  const { reset: resetQueries } = useQueryErrorResetBoundary();

  function tryAgain() {
    resetQueries();
    retry();
  }

  return (
    <CalmTone justify="center" {...props}>
      <EmptyState
        role="alert"
        illustration={<ErrorIllustration />}
        title={t("title")}
        titleAs={titleAs}
        description={toErrorMessage(error)}
        actions={
          <>
            <Button onClick={tryAgain}>{t("tryAgain")}</Button>
            <Link href={routes.home} className={buttonVariants({ variant: "outline" })}>
              {t("goHome")}
            </Link>
          </>
        }
      />
    </CalmTone>
  );
}

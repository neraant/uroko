"use client";

import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { catchError, type ErrorInfo } from "next/error";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";

export const SectionErrorBoundary = catchError((_props, errorInfo) => <SectionError {...errorInfo} />);

function SectionError({ error, retry }: ErrorInfo) {
  const t = useTranslations("common.error");
  const toErrorMessage = useErrorMessage();
  const { reset: resetQueries } = useQueryErrorResetBoundary();

  function tryAgain() {
    resetQueries();
    retry();
  }

  return (
    <Banner
      variant="destructive"
      title={toErrorMessage(error)}
      actions={
        <Button variant="outline" size="sm" onClick={tryAgain}>
          {t("tryAgain")}
        </Button>
      }
    />
  );
}

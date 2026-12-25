"use client";

import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { catchError, type ErrorInfo } from "next/error";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { SectionCard } from "@/shared/layout/section-card";

type SectionErrorProps = {
  title: string;
};

function SectionError({ title, error, retry }: SectionErrorProps & Pick<ErrorInfo, "error" | "retry">) {
  const t = useTranslations("common.error");
  const toErrorMessage = useErrorMessage();
  const { reset: resetQueries } = useQueryErrorResetBoundary();

  function tryAgain() {
    resetQueries();
    retry();
  }

  return (
    <SectionCard title={title}>
      <FormError>{toErrorMessage(error)}</FormError>
      <Button variant="outline" className="self-start" onClick={tryAgain}>
        {t("tryAgain")}
      </Button>
    </SectionCard>
  );
}

export const SectionErrorBoundary = catchError<SectionErrorProps>(({ title }, { error, retry }) => (
  <SectionError title={title} error={error} retry={retry} />
));

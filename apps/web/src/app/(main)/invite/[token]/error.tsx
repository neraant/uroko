"use client";

import { ORPCError } from "@orpc/client";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ErrorPageProps, ErrorState } from "@/shared/error/error-state";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const t = useTranslations("invitation.page.invalid");
  const toErrorMessage = useErrorMessage();
  const isInvalidLink =
    error instanceof ORPCError && ["NOT_FOUND", "CONFLICT", "BAD_REQUEST"].includes(String(error.code));

  if (!isInvalidLink) {
    return <ErrorState error={error} retry={retry} />;
  }
  return (
    <EmptyState
      role="alert"
      title={t("title")}
      titleAs="h1"
      description={toErrorMessage(error)}
      actions={
        <Link href={routes.home} className={buttonVariants({ variant: "outline" })}>
          {t("action")}
        </Link>
      }
    />
  );
}

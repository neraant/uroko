"use client";

import { isDefinedError } from "@orpc/client";
import { useMutation } from "@tanstack/react-query";
import { DELETION_TOKEN_PARAM } from "@workspace/contract/profile/account-deletion.schema";
import { ProfileErrorCode } from "@workspace/contract/profile/profile.error-code";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { cn } from "@workspace/design-system/lib/utils";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { DeletionLosses } from "@/module/profile/components/deletion-losses";
import { clearUnsent } from "@/shared/auth/clear-unsent";
import { beginSessionChange, endSessionChange } from "@/shared/auth/session-change";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

export function ConfirmDeletion() {
  const t = useTranslations("profile.deletion");
  const toErrorMessage = useErrorMessage();
  const changeSession = useSessionChange();
  const token = useSearchParams().get(DELETION_TOKEN_PARAM);
  const { mutate, error, isPending, isSuccess } = useMutation(
    orpc.profile.confirmDeletion.mutationOptions({
      onMutate: beginSessionChange,
      onError: endSessionChange,
      onSuccess: () => {
        clearUnsent();
        changeSession(`${routes.signIn}?deleted=1`);
      },
    }),
  );
  const isLinkInvalid = isDefinedError(error) && error.data.code === ProfileErrorCode.DeletionLinkInvalid;

  if (!token || isLinkInvalid) {
    return (
      <EmptyState
        title={t("invalidLink.title")}
        description={t("invalidLink.description")}
        actions={
          <Link href={routes.settingsAccount} className={buttonVariants()}>
            {t("invalidLink.action")}
          </Link>
        }
      />
    );
  }

  return (
    <Card as="section" padding="lg" gap="md">
      <Card.Header>
        <Card.Title variant="heading-sm" as="h2">
          {t("confirm.title")}
        </Card.Title>
        <Card.Description>{t("confirm.warning")}</Card.Description>
      </Card.Header>
      <SectionErrorBoundary>
        <Suspense fallback={<DeletionLosses.Skeleton />}>
          <DeletionLosses />
        </Suspense>
      </SectionErrorBoundary>
      {error && <FormError>{toErrorMessage(error)}</FormError>}
      <Card.Footer className="flex-wrap gap-3">
        <Link href={routes.settingsAccount} className={cn(buttonVariants({ variant: "outline" }))}>
          {t("confirm.keep")}
        </Link>
        <SubmitButton
          type="button"
          variant="destructive"
          loading={isPending || isSuccess}
          onClick={() => mutate({ token })}
        >
          {t("confirm.submit")}
        </SubmitButton>
      </Card.Footer>
    </Card>
  );
}

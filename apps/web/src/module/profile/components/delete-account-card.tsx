"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { DeletionLosses } from "@/module/profile/components/deletion-losses";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

export function DeleteAccountCard() {
  const t = useTranslations("profile.deletion");
  const { reset, ...request } = useMutation(orpc.profile.requestDeletion.mutationOptions());

  return (
    <Card as="section" padding="lg" gap="md">
      <Card.Header>
        <Card.Title variant="heading-sm" as="h2">
          {t("title")}
        </Card.Title>
        <Card.Description>{t("description")}</Card.Description>
      </Card.Header>
      <Card.Footer>
        <AlertDialog onOpenChange={(isOpen) => isOpen && reset()}>
          <AlertDialogTrigger render={<Button variant="outline" />}>{t("open")}</AlertDialogTrigger>
          <AlertDialogContent>
            {request.isSuccess ? (
              <LinkSent />
            ) : (
              <RequestLink onSend={() => request.mutate({})} isPending={request.isPending} error={request.error} />
            )}
          </AlertDialogContent>
        </AlertDialog>
      </Card.Footer>
    </Card>
  );
}

type RequestLinkProps = { onSend: () => void; isPending: boolean; error: Error | null };

function RequestLink({ onSend, isPending, error }: RequestLinkProps) {
  const t = useTranslations("profile.deletion");
  const toErrorMessage = useErrorMessage();

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{t("confirm.title")}</AlertDialogTitle>
        <AlertDialogDescription>{t("description")}</AlertDialogDescription>
      </AlertDialogHeader>
      <SectionErrorBoundary>
        <Suspense fallback={<DeletionLosses.Skeleton />}>
          <DeletionLosses />
        </Suspense>
      </SectionErrorBoundary>
      {error && <FormError>{toErrorMessage(error)}</FormError>}
      <AlertDialogFooter>
        <AlertDialogClose render={<Button variant="outline" />}>{t("cancel")}</AlertDialogClose>
        <SubmitButton type="button" variant="destructive" loading={isPending} onClick={onSend}>
          {t("send")}
        </SubmitButton>
      </AlertDialogFooter>
    </>
  );
}

function LinkSent() {
  const t = useTranslations("profile.deletion.sent");

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{t("title")}</AlertDialogTitle>
        <AlertDialogDescription>{t("description")}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose render={<Button variant="outline" />}>{t("close")}</AlertDialogClose>
      </AlertDialogFooter>
    </>
  );
}

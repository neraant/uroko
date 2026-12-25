"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormHeader } from "@/module/auth/components/form-header";
import { useErrorMessage } from "@/shared/error/use-error-message";

type CheckEmailProps = {
  description: string;
  hint?: string;
  onSendAgain: () => Promise<{ error: unknown }>;
  onChangeEmail: VoidFunction;
};

export function CheckEmail({ description, hint, onSendAgain, onChangeEmail }: CheckEmailProps) {
  const t = useTranslations("auth.checkEmail");
  const toErrorMessage = useErrorMessage();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function sendAgain() {
    startTransition(async () => {
      const { error } = await onSendAgain();
      setErrorMessage(error ? toErrorMessage(error) : undefined);
      if (!error) {
        toast.add({ title: t("sentAgain"), type: "success" });
      }
    });
  }

  return (
    <>
      <div role="status">
        <FormHeader title={t("title")} description={description} />
      </div>
      <Column gap="md">
        <FormError>{errorMessage}</FormError>
        <Typography variant="text-sm" color="muted">
          {hint ?? t("hint")}
        </Typography>
        <SubmitButton type="button" variant="outline" className="w-full" loading={isPending} onClick={sendAgain}>
          {t("sendAgain")}
        </SubmitButton>
        <Button variant="ghost" className="w-full" onClick={onChangeEmail}>
          {t("changeEmail")}
        </Button>
      </Column>
    </>
  );
}

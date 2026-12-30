"use client";

import { createGoogleFailurePath, GOOGLE_PROVIDER } from "@workspace/contract/auth/auth.return-path";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Separator } from "@workspace/design-system/components/ui/separator";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { GoogleLogo } from "@/module/auth/components/google-logo";
import { authClient } from "@/shared/auth/auth.client";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { routes } from "@/shared/routes.const";

type GoogleSignInProps = { returnPath: string | null };

export function GoogleSignIn({ returnPath }: GoogleSignInProps) {
  const t = useTranslations("auth.google");
  const pathname = usePathname();
  const toErrorMessage = useErrorMessage();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function openGoogle() {
    startTransition(async () => {
      const { error } = await authClient.signIn.social({
        provider: GOOGLE_PROVIDER,
        callbackURL: returnPath ?? routes.home,
        errorCallbackURL: createGoogleFailurePath(pathname, returnPath),
      });
      setErrorMessage(error ? toErrorMessage(error) : undefined);
    });
  }

  return (
    <Column gap="md">
      <Row gap="sm" className="flex-nowrap">
        <Separator className="flex-1" />
        <Typography as="span" variant="text-sm" color="muted">
          {t("or")}
        </Typography>
        <Separator className="flex-1" />
      </Row>
      <FormError>{errorMessage}</FormError>
      <SubmitButton type="button" variant="outline" className="w-full" loading={isPending} onClick={openGoogle}>
        {!isPending && <GoogleLogo />}
        {t("submit")}
      </SubmitButton>
    </Column>
  );
}

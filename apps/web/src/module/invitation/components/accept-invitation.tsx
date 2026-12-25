"use client";

import { useMutation } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useSwitchAccount } from "@/module/invitation/hooks/use-switch-account";
import { useSessionChange } from "@/shared/auth/use-session-change";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type AcceptInvitationProps = { token: string; path: string; tutorName: string; email: string };

export function AcceptInvitation({ token, path, tutorName, email }: AcceptInvitationProps) {
  const t = useTranslations("invitation.page");
  const toErrorMessage = useErrorMessage();
  const reloadAs = useSessionChange();
  const { switchAccount, isPending: isSwitching } = useSwitchAccount(path);
  const accept = useMutation(
    orpc.invitation.accept.mutationOptions({
      onSuccess: () => {
        toast.add({ title: t("accepted", { tutorName }), type: "success" });
        reloadAs(routes.dashboard);
      },
    }),
  );

  return (
    <>
      <Card.Header>
        <Card.Title variant="heading-sm" as="h1" className="wrap-anywhere">
          {t("heading", { tutorName })}
        </Card.Title>
        <Card.Description>{t("accept")}</Card.Description>
      </Card.Header>
      <Column gap="md">
        <FormError>{accept.error && toErrorMessage(accept.error)}</FormError>
        <SubmitButton
          type="button"
          className="w-full"
          loading={accept.isPending || accept.isSuccess}
          onClick={() => accept.mutate({ token })}
        >
          {t("submit")}
        </SubmitButton>
        <Typography variant="text-sm" color="muted" className="wrap-anywhere">
          {t("signedInAs", { email })}
        </Typography>
        <Button variant="ghost" className="w-full" disabled={isSwitching} onClick={switchAccount}>
          {t("otherAccount")}
        </Button>
      </Column>
    </>
  );
}

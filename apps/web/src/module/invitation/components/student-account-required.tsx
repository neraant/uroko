"use client";

import { Card } from "@workspace/design-system/components/ui/card";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { useTranslations } from "next-intl";
import { useSwitchAccount } from "@/module/invitation/hooks/use-switch-account";

export function StudentAccountRequired({ email, path }: { email: string; path: string }) {
  const t = useTranslations("invitation.page.wrongRole");
  const { switchAccount, isPending } = useSwitchAccount(path);

  return (
    <>
      <Card.Header>
        <Card.Title variant="heading-sm" as="h1">
          {t("title")}
        </Card.Title>
        <Card.Description className="wrap-anywhere">{t("description", { email })}</Card.Description>
      </Card.Header>
      <SubmitButton type="button" className="w-full" loading={isPending} onClick={switchAccount}>
        {t("action")}
      </SubmitButton>
    </>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { CreateAccountForm } from "@/module/auth/components/create-account-form";
import { authClient } from "@/shared/auth/auth.client";
import { useReturnPath } from "@/shared/auth/use-return-path";

export function SignUpForm() {
  const t = useTranslations("auth.signUp");
  const returnPath = useReturnPath();

  return (
    <CreateAccountForm
      title={t("title")}
      description={t("description")}
      returnPath={returnPath}
      createAccount={(values, callbackURL) => authClient.signUp.email({ ...values, callbackURL })}
    />
  );
}

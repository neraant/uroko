"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createConfirmedPath } from "@workspace/contract/auth/auth.return-path";
import { PasswordField } from "@workspace/design-system/components/forms/password-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthLink } from "@/module/auth/components/auth-link";
import { CheckEmail } from "@/module/auth/components/check-email";
import { FormHeader } from "@/module/auth/components/form-header";
import { GoogleFailure } from "@/module/auth/components/google-failure";
import { GoogleSignIn } from "@/module/auth/components/google-sign-in";
import { type SignUpFormType, signUpSchema } from "@/module/auth/schema/sign-up.schema";
import { authClient } from "@/shared/auth/auth.client";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { getSignInPath } from "@/shared/routes.const";

type CreateAccountFormProps = {
  title: string;
  description: string;
  defaultEmail?: string;
  returnPath: string | null;
  createAccount: (values: SignUpFormType, callbackURL: string) => Promise<{ error: unknown }>;
};

export function CreateAccountForm(props: CreateAccountFormProps) {
  const { title, description, defaultEmail = "", returnPath, createAccount } = props;
  const t = useTranslations("auth");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const callbackURL = createConfirmedPath(returnPath);
  const [sentTo, setSentTo] = useState<string>();
  const { control, handleSubmit, setError, formState } = useForm<SignUpFormType>({
    resolver: zodResolver(signUpSchema, { error: toIssueText }),
    defaultValues: { name: "", email: defaultEmail, password: "" },
  });

  async function signUp(values: SignUpFormType) {
    const { error } = await createAccount(values, callbackURL);

    if (error) {
      setError("root", { message: toErrorMessage(error) });
      return;
    }

    setSentTo(values.email);
  }

  if (sentTo) {
    return (
      <CheckEmail
        description={t("checkEmail.confirm", { email: sentTo })}
        hint={t("checkEmail.signUpHint")}
        onSendAgain={() => authClient.sendVerificationEmail({ email: sentTo, callbackURL })}
        onChangeEmail={() => setSentTo(undefined)}
      />
    );
  }

  return (
    <>
      <FormHeader title={title} description={description} />
      {/* `post` keeps the password out of the URL if the form is submitted before hydration. */}
      <form method="post" noValidate onSubmit={handleSubmit(signUp)}>
        <Column gap="md">
          <GoogleFailure />
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="name" label={t("fields.name")} autoComplete="name" />
          <TextField control={control} name="email" label={t("fields.email")} type="email" autoComplete="email" />
          <PasswordField control={control} name="password" label={t("fields.password")} autoComplete="new-password" />
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {t("signUp.submit")}
          </SubmitButton>
          <GoogleSignIn returnPath={returnPath} />
          <Typography variant="text-sm" color="muted">
            {t("signUp.hasAccount")} <AuthLink href={getSignInPath(returnPath)}>{t("signUp.signInLink")}</AuthLink>
          </Typography>
        </Column>
      </form>
    </>
  );
}

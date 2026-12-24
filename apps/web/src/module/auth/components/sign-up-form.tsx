"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordField } from "@workspace/design-system/components/forms/password-field";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { type SignUpFormType, signUpSchema } from "@/module/auth/schema/sign-up.schema";
import { useSessionChange } from "@/module/auth/utils/use-session-change";
import { authClient } from "@/shared/auth/auth.client";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { useIssueText } from "@/shared/i18n/use-issue-text";
import { routes } from "@/shared/routes.const";

export function SignUpForm() {
  const t = useTranslations("auth");
  const toErrorMessage = useErrorMessage();
  const toIssueText = useIssueText();
  const changeSession = useSessionChange();
  const { control, handleSubmit, setError, formState } = useForm<SignUpFormType>({
    resolver: zodResolver(signUpSchema, { error: toIssueText }),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function signUp(values: SignUpFormType) {
    const { error } = await authClient.signUp.email(values);

    if (error) {
      setError("root", { message: toErrorMessage(error) });
      return;
    }

    changeSession(routes.home);
  }

  return (
    <>
      <Card.Header>
        <Card.Title variant="heading-sm" as="h1">
          {t("signUp.title")}
        </Card.Title>
        <Card.Description>{t("signUp.description")}</Card.Description>
      </Card.Header>
      {/* `post` keeps the password out of the URL if the form is submitted before hydration. */}
      <form method="post" noValidate onSubmit={handleSubmit(signUp)}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="name" label={t("fields.name")} autoComplete="name" />
          <TextField control={control} name="email" label={t("fields.email")} type="email" autoComplete="email" />
          <PasswordField control={control} name="password" label={t("fields.password")} autoComplete="new-password" />
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {t("signUp.submit")}
          </SubmitButton>
          <Typography variant="text-sm" color="muted">
            {t("signUp.hasAccount")}{" "}
            <Link href={routes.signIn} className="text-foreground underline">
              {t("signUp.signInLink")}
            </Link>
          </Typography>
        </Column>
      </form>
    </>
  );
}

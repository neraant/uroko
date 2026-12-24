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
import { useForm } from "react-hook-form";
import { authTexts } from "@/module/auth/const/texts.const";
import { type SignInFormType, signInSchema } from "@/module/auth/schema/sign-in.schema";
import { toAuthErrorMessage } from "@/module/auth/utils/auth-error.message";
import { useSessionChange } from "@/module/auth/utils/use-session-change";
import { authClient } from "@/shared/auth/auth.client";
import { routes } from "@/shared/routes.const";

export function SignInForm() {
  const changeSession = useSessionChange();
  const { control, handleSubmit, setError, formState } = useForm<SignInFormType>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function signIn(values: SignInFormType) {
    const { error } = await authClient.signIn.email(values);

    if (error) {
      setError("root", { message: toAuthErrorMessage(error) });
      return;
    }

    changeSession(routes.home);
  }

  return (
    <>
      <Card.Header>
        <Card.Title variant="heading-sm" as="h1">
          {authTexts.signIn.title}
        </Card.Title>
        <Card.Description>{authTexts.signIn.description}</Card.Description>
      </Card.Header>
      {/* `post` keeps the password out of the URL if the form is submitted before hydration. */}
      <form method="post" noValidate onSubmit={handleSubmit(signIn)}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="email" label={authTexts.fields.email} type="email" autoComplete="email" />
          <PasswordField
            control={control}
            name="password"
            label={authTexts.fields.password}
            autoComplete="current-password"
          />
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {authTexts.signIn.submit}
          </SubmitButton>
          <Typography variant="text-sm" color="muted">
            {authTexts.signIn.noAccount}{" "}
            <Link href={routes.signUp} className="text-foreground underline">
              {authTexts.signIn.signUpLink}
            </Link>
          </Typography>
        </Column>
      </form>
    </>
  );
}

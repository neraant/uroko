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
import { type SignUpFormType, signUpSchema } from "@/module/auth/schema/sign-up.schema";
import { toAuthErrorMessage } from "@/module/auth/utils/auth-error.message";
import { useSessionChange } from "@/module/auth/utils/use-session-change";
import { authClient } from "@/shared/auth/auth.client";
import { routes } from "@/shared/routes.const";

export function SignUpForm() {
  const changeSession = useSessionChange();
  const { control, handleSubmit, setError, formState } = useForm<SignUpFormType>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function signUp(values: SignUpFormType) {
    const { error } = await authClient.signUp.email(values);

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
          {authTexts.signUp.title}
        </Card.Title>
        <Card.Description>{authTexts.signUp.description}</Card.Description>
      </Card.Header>
      {/* `post` keeps the password out of the URL if the form is submitted before hydration. */}
      <form method="post" noValidate onSubmit={handleSubmit(signUp)}>
        <Column gap="md">
          <FormError>{formState.errors.root?.message}</FormError>
          <TextField control={control} name="name" label={authTexts.fields.name} autoComplete="name" />
          <TextField control={control} name="email" label={authTexts.fields.email} type="email" autoComplete="email" />
          <PasswordField
            control={control}
            name="password"
            label={authTexts.fields.password}
            autoComplete="new-password"
          />
          <SubmitButton loading={formState.isSubmitting} className="w-full">
            {authTexts.signUp.submit}
          </SubmitButton>
          <Typography variant="text-sm" color="muted">
            {authTexts.signUp.hasAccount}{" "}
            <Link href={routes.signIn} className="text-foreground underline">
              {authTexts.signUp.signInLink}
            </Link>
          </Typography>
        </Column>
      </form>
    </>
  );
}

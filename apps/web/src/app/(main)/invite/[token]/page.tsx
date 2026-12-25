"use client";

import { useMutation } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CreateAccountForm } from "@/module/auth/components/create-account-form";
import { Invitation } from "@/module/invitation/components/invitation";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

export default function Page() {
  const t = useTranslations("invitation.page");
  const { token } = useParams<{ token: string }>();
  const path = `${routes.invite}/${token}`;
  const { mutateAsync: signUp } = useMutation(orpc.invitation.signUp.mutationOptions());

  return (
    <Suspense fallback={<Invitation.Skeleton />}>
      <Invitation
        token={token}
        path={path}
        renderSignUp={({ tutorName, email }) => (
          <CreateAccountForm
            title={t("heading", { tutorName })}
            description={t("signUp")}
            defaultEmail={email ?? undefined}
            returnPath={path}
            createAccount={(values) =>
              signUp({ ...values, token }).then(
                () => ({ error: null }),
                (error: unknown) => ({ error }),
              )
            }
          />
        )}
      />
    </Suspense>
  );
}

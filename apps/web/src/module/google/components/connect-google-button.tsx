"use client";

import { useMutation } from "@tanstack/react-query";
import { SubmitButton } from "@workspace/design-system/components/ui/submit-button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useRouter } from "next/navigation";
import type { PropsWithChildren } from "react";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

export function ConnectGoogleButton({ children }: PropsWithChildren) {
  const router = useRouter();
  const toErrorMessage = useErrorMessage();
  const { mutate, isPending, isSuccess } = useMutation(
    orpc.google.startConnect.mutationOptions({
      onSuccess: ({ url }) => router.push(url),
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
    }),
  );

  return (
    <SubmitButton type="button" className="self-start" loading={isPending || isSuccess} onClick={() => mutate({})}>
      {children}
    </SubmitButton>
  );
}

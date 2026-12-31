"use client";

import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { EyeIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type ShowMaterialButtonProps = { lessonId: string; fileId: string };

export function ShowMaterialButton({ lessonId, fileId }: ShowMaterialButtonProps) {
  const t = useTranslations("call.material");
  const toErrorMessage = useErrorMessage();
  const { data: scope } = useSuspenseQuery(orpc.auth.me.queryOptions());
  const { mutate, isPending } = useMutation(
    orpc.call.showMaterial.mutationOptions({
      onSuccess: () => toast.add({ title: t("shown"), type: "success" }),
      onError: (error) => toast.add({ title: toErrorMessage(error), type: "error" }),
    }),
  );

  if (scope.actor.role === UserRole.Student) {
    return null;
  }
  return (
    <Button size="sm" disabled={isPending} onClick={() => mutate({ id: lessonId, fileId })}>
      <EyeIcon aria-hidden />
      {t("show")}
    </Button>
  );
}

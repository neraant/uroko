import { useMutation } from "@tanstack/react-query";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { HandIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type HandToggleProps = { lessonId: string; isRaised: boolean };

export function HandToggle({ lessonId, isRaised }: HandToggleProps) {
  const t = useTranslations("call.hand");
  const toErrorMessage = useErrorMessage();
  const { mutate, isPending } = useMutation(
    orpc.call.setHand.mutationOptions({
      onError: (error) => toast.add({ title: toErrorMessage(error), type: "error" }),
    }),
  );
  const label = isRaised ? t("lower") : t("raise");

  return (
    <Button
      variant={isRaised ? "default" : "outline"}
      aria-label={label}
      disabled={isPending}
      onClick={() => mutate({ id: lessonId, isRaised: !isRaised })}
    >
      <HandIcon aria-hidden />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}

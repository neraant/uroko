import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/design-system/components/ui/alert-dialog";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { CircleStopIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";

type EndCallButtonProps = { isPending: boolean; error: unknown; onEnd: () => void };

export function EndCallButton({ isPending, error, onEnd }: EndCallButtonProps) {
  const t = useTranslations("call.end");
  const toErrorMessage = useErrorMessage();

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" aria-label={t("action")} />}>
        <CircleStopIcon aria-hidden />
        <span className="hidden sm:inline">{t("action")}</span>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError>{error ? toErrorMessage(error) : null}</FormError>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{t("cancel")}</AlertDialogClose>
          <Button variant="destructive" disabled={isPending} onClick={onEnd}>
            {t("submit")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

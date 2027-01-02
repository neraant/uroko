import { CircleAlertIcon, ClockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export function OutgoingMessageStatus({ isSending }: { isSending: boolean }) {
  const t = useTranslations("chat.message");

  return isSending ? (
    <ClockIcon role="img" aria-label={t("sending")} className="size-3.5" />
  ) : (
    <CircleAlertIcon role="img" aria-label={t("notSent")} className="size-3.5" />
  );
}

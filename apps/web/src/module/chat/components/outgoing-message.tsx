import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { CircleAlertIcon, ClockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { MessageBubble } from "@/module/chat/components/message-bubble";
import type { OutgoingMessageType } from "@/module/chat/hooks/use-unsent-messages";

type OutgoingMessageProps = {
  message: OutgoingMessageType;
  onSendAgain: VoidFunction;
  onDiscard: VoidFunction;
};

export function OutgoingMessage({ message, onSendAgain, onDiscard }: OutgoingMessageProps) {
  const t = useTranslations("chat.message");
  const { text, files, createdAt, errorText, isSending } = message;

  return (
    <MessageBubble
      text={text}
      files={files}
      createdAt={createdAt}
      isOwn
      status={
        isSending ? (
          <ClockIcon role="img" aria-label={t("sending")} className="size-3.5" />
        ) : (
          <CircleAlertIcon role="img" aria-label={t("notSent")} className="size-3.5" />
        )
      }
    >
      {!isSending && (
        <Row gap="sm" justify="end">
          <span role="alert" className="text-xs text-destructive">
            {t("notSent")}. {errorText}
          </span>
          <Button size="xs" variant="outline" onClick={onSendAgain}>
            {t("sendAgain")}
          </Button>
          <Button size="xs" variant="ghost" onClick={onDiscard}>
            {t("discard")}
          </Button>
        </Row>
      )}
    </MessageBubble>
  );
}

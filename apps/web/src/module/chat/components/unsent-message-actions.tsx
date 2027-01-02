import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { useTranslations } from "next-intl";

type UnsentMessageActionsProps = {
  errorText: string | null;
  onSendAgain: VoidFunction;
  onDiscard: VoidFunction;
};

export function UnsentMessageActions({ errorText, onSendAgain, onDiscard }: UnsentMessageActionsProps) {
  const t = useTranslations("chat.message");

  return (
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
  );
}

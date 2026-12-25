import { zodResolver } from "@hookform/resolvers/zod";
import { type SendMessageInputType, sendMessageInputSchema } from "@workspace/contract/chat/chat.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldError } from "@workspace/design-system/components/ui/field";
import { Textarea } from "@workspace/design-system/components/ui/textarea";
import { SendHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, useId } from "react";
import { useForm } from "react-hook-form";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type MessageComposerProps = {
  onSend: (text: string) => void;
};

type ValuesType = Pick<SendMessageInputType, "text">;

const valuesSchema = sendMessageInputSchema.pick({ text: true });

export function MessageComposer({ onSend }: MessageComposerProps) {
  const t = useTranslations("chat.composer");
  const errorId = useId();
  const { register, handleSubmit, reset, getValues, formState } = useForm<ValuesType>({
    resolver: zodResolver(valuesSchema, { error: useIssueText() }),
    defaultValues: { text: "" },
  });
  const error = formState.errors.text?.message;

  const submit = handleSubmit(({ text }) => {
    onSend(text);
    reset();
  });

  function sendOnEnter(event: KeyboardEvent) {
    const hasKeyboard = window.matchMedia("(pointer: fine)").matches;
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || !hasKeyboard) {
      return;
    }
    event.preventDefault();
    if (getValues("text").trim() !== "") {
      void submit();
    }
  }

  return (
    <form method="post" noValidate onSubmit={submit}>
      <Column gap="xs">
        <Row gap="sm" align="end" wrap={false}>
          <Textarea
            {...register("text")}
            rows={1}
            className="max-h-40 min-h-10 resize-none"
            placeholder={t("placeholder")}
            aria-label={t("label")}
            aria-invalid={error !== undefined}
            aria-describedby={error && errorId}
            onKeyDown={sendOnEnter}
          />
          <Button type="submit" size="icon" aria-label={t("send")}>
            <SendHorizontalIcon />
          </Button>
        </Row>
        {error && <FieldError id={errorId}>{error}</FieldError>}
      </Column>
    </form>
  );
}

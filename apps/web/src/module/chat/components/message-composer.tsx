import { zodResolver } from "@hookform/resolvers/zod";
import { MESSAGE_FILES_MAX, messageTextSchema } from "@workspace/contract/chat/chat.schema";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { SUPPORTED_EXTENSIONS } from "@workspace/contract/file/file.type";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldError } from "@workspace/design-system/components/ui/field";
import { Textarea } from "@workspace/design-system/components/ui/textarea";
import { PaperclipIcon, SendHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ClipboardEvent, type KeyboardEvent, useId, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { MessageFilesType } from "@/module/chat/hooks/use-message-files";
import { FileUploadList } from "@/shared/file/file-upload-list";
import { useIssueText } from "@/shared/i18n/use-issue-text";

type MessageComposerProps = {
  files: MessageFilesType;
  onSend: (text: string, files: FileDtoType[]) => void;
};

const valuesSchema = z.object({ text: messageTextSchema });

export function MessageComposer({ files, onSend }: MessageComposerProps) {
  const t = useTranslations("chat.composer");
  const errorId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hasTriedToSend, setHasTriedToSend] = useState(false);
  const { register, handleSubmit, reset, control, formState } = useForm({
    resolver: zodResolver(valuesSchema, { error: useIssueText() }),
    defaultValues: { text: "" },
  });
  const isEmpty = useWatch({ control, name: "text" }).trim() === "" && files.uploads.length === 0;
  const error = formState.errors.text?.message ?? getProblem();

  function getProblem(): string | undefined {
    if (files.hasTooMany) {
      return t("filesMax", { max: MESSAGE_FILES_MAX });
    }
    if (hasTriedToSend && files.hasUnfinished) {
      return t("filesNotReady");
    }
    return hasTriedToSend && isEmpty ? t("empty") : undefined;
  }

  const submit = handleSubmit(({ text }) => {
    const canSend = !isEmpty && !files.hasUnfinished;
    setHasTriedToSend(!canSend);
    if (canSend) {
      onSend(text, files.files);
      files.clear();
      reset();
    }
  });

  function sendOnEnter(event: KeyboardEvent) {
    const hasKeyboard = window.matchMedia("(pointer: fine)").matches;
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || !hasKeyboard) {
      return;
    }
    event.preventDefault();
    if (!isEmpty) {
      void submit();
    }
  }

  function attachPasted(event: ClipboardEvent) {
    const pasted = Array.from(event.clipboardData.files);
    if (pasted.length > 0) {
      event.preventDefault();
      files.add(pasted);
    }
  }

  return (
    <form method="post" noValidate onSubmit={submit}>
      <Column gap="sm">
        <FileUploadList
          uploads={files.uploads}
          retry={files.retry}
          remove={files.remove}
          className="max-h-48 overflow-y-auto"
        />
        <Row gap="sm" align="end" wrap={false}>
          <input
            ref={fileInputRef}
            type="file"
            hidden
            multiple
            accept={SUPPORTED_EXTENSIONS.join(",")}
            onChange={({ target }) => {
              files.add(Array.from(target.files ?? []));
              target.value = "";
            }}
          />
          <Button variant="outline" size="icon" aria-label={t("attach")} onClick={() => fileInputRef.current?.click()}>
            <PaperclipIcon />
          </Button>
          <Textarea
            {...register("text")}
            rows={1}
            className="max-h-40 min-h-10 resize-none"
            placeholder={t("placeholder")}
            aria-label={t("label")}
            aria-invalid={error !== undefined}
            aria-describedby={error && errorId}
            onKeyDown={sendOnEnter}
            onPaste={attachPasted}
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

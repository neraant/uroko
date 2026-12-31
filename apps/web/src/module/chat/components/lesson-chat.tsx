"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { Activity, type ReactNode, use, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import { ChatMessages } from "@/module/chat/components/chat-messages";
import { ChatRoom } from "@/module/chat/components/chat-room";
import { lessonChatQuery } from "@/module/chat/utils/chat.query";
import { OpenFileContext } from "@/module/chat/utils/open-file.context";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";
import { FilePreview } from "@/shared/file/viewer/file-preview";

type LessonChatProps = {
  lessonId: string;
  renderFileActions?: (file: ViewableFileType) => ReactNode;
};

export function LessonChat({ lessonId, renderFileActions }: LessonChatProps) {
  use(browser());
  const t = useTranslations("chat.lesson");
  const {
    data: { chatId },
  } = useSuspenseQuery(lessonChatQuery(lessonId));
  const [file, setFile] = useState<ViewableFileType | null>(null);
  const openedFrom = useRef<Element | null>(null);

  useEffect(() => {
    if (!file && openedFrom.current instanceof HTMLElement) {
      openedFrom.current.focus();
      openedFrom.current = null;
    }
  }, [file]);

  function open(opened: ViewableFileType) {
    openedFrom.current = document.activeElement;
    setFile(opened);
  }

  if (!chatId) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    );
  }
  return (
    <>
      <Activity mode={file ? "hidden" : "visible"}>
        <OpenFileContext value={open}>
          <ChatRoom chatId={chatId} />
        </OpenFileContext>
      </Activity>
      {file && (
        <FilePreview
          file={file}
          backLabel={t("backToChat")}
          onBack={() => setFile(null)}
          actions={renderFileActions?.(file)}
          className="-m-4 min-h-0 flex-1"
        />
      )}
    </>
  );
}

LessonChat.Skeleton = ChatMessages.Skeleton;

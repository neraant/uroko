"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";

type ChatPanelProps = {
  lessonId: string;
};

export function ChatPanel(_props: ChatPanelProps) {
  const t = useTranslations("chat.lesson");

  return (
    <Typography variant="text-sm" color="muted">
      {t("empty")}
    </Typography>
  );
}

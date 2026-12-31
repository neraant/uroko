"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";

type BoardPanelProps = {
  lessonId: string;
};

export function BoardPanel(_props: BoardPanelProps) {
  const t = useTranslations("board.lesson");

  return (
    <Typography variant="text-sm" color="muted">
      {t("empty")}
    </Typography>
  );
}

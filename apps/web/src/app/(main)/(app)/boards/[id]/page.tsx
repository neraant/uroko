"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { Board } from "@/module/board/components/board";

export default function Page() {
  const t = useTranslations("board.card");

  return (
    <Column className="flex-1">
      <Typography as="h1" variant="heading-md">
        {t("title")}
      </Typography>
      <Board />
    </Column>
  );
}

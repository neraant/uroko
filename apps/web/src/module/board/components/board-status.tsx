"use client";

import { Badge } from "@workspace/design-system/components/ui/badge";
import { useTranslations } from "next-intl";
import type { BoardSyncStateType } from "@/module/board/utils/board-sync";

const BADGE_VARIANT = {
  saved: "success",
  saving: "secondary",
  offline: "warning",
  rejected: "destructive",
} as const;

type BoardStatusProps = {
  status: BoardSyncStateType["status"];
};

export function BoardStatus({ status }: BoardStatusProps) {
  const t = useTranslations("board.status");

  return (
    <Badge role="status" variant={BADGE_VARIANT[status]}>
      {t(status)}
    </Badge>
  );
}

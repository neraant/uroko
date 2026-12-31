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
  canDraw: boolean;
};

export function BoardStatus({ status, canDraw }: BoardStatusProps) {
  const t = useTranslations("board.status");

  const isViewOnly = !canDraw && status === "saved";

  return (
    <Badge role="status" variant={isViewOnly ? "secondary" : BADGE_VARIANT[status]}>
      {t(isViewOnly ? "viewOnly" : status)}
    </Badge>
  );
}

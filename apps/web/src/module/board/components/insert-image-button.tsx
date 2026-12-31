"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { Button } from "@workspace/design-system/components/ui/button";
import { PresentationIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { orpc } from "@/shared/orpc/orpc.client";

export function InsertImageButton({ onInsert }: { onInsert: VoidFunction }) {
  const t = useTranslations("board.lesson");
  const { data: scope } = useSuspenseQuery(orpc.auth.me.queryOptions());

  if (scope.actor.role === UserRole.Student) {
    return null;
  }
  return (
    <Button variant="outline" size="sm" onClick={onInsert}>
      <PresentationIcon aria-hidden />
      {t("insertImage")}
    </Button>
  );
}

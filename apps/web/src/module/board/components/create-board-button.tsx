"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@workspace/design-system/components/ui/button";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BoardNameDialog } from "@/module/board/components/board-name-dialog";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type CreateBoardButtonProps = {
  label: string;
};

export function CreateBoardButton({ label }: CreateBoardButtonProps) {
  const t = useTranslations("board.create");
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const { mutateAsync } = useMutation(
    orpc.board.create.mutationOptions({
      onSuccess: ({ id }) => {
        setIsOpen(false);
        router.push(`${routes.boards}/${id}`);
      },
    }),
  );

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>{label}</Button>
      <BoardNameDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t("title")}
        submitLabel={t("submit")}
        onSubmit={(name) => mutateAsync({ name })}
      />
    </>
  );
}

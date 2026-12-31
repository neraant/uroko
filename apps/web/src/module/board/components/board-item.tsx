"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BOARD_NAME_MAX_LENGTH, BoardKind, type BoardListItemType } from "@workspace/contract/board/board.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/design-system/components/ui/dropdown-menu";
import { toast } from "@workspace/design-system/components/ui/toast";
import { CopyIcon, EllipsisVerticalIcon, LayoutTemplateIcon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { BoardNameDialog } from "@/module/board/components/board-name-dialog";
import { DeleteBoardDialog } from "@/module/board/components/delete-board-dialog";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type BoardItemProps = {
  board: BoardListItemType;
};

export function BoardItem({ board }: BoardItemProps) {
  const { id, kind, name, changedAt } = board;
  const t = useTranslations("board");
  const format = useFormatter();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<"rename" | "copy" | "template" | "use" | "delete" | null>(null);
  const close = () => setDialog(null);
  const refreshList = () => queryClient.invalidateQueries({ queryKey: orpc.board.list.key() });

  const rename = useMutation(
    orpc.board.rename.mutationOptions({
      onSuccess: async () => {
        await Promise.all([
          refreshList(),
          queryClient.invalidateQueries({ queryKey: orpc.board.get.key({ input: { id } }) }),
        ]);
        close();
      },
    }),
  );
  const copy = useMutation(orpc.board.copy.mutationOptions({ onSuccess: refreshList }));

  async function copyHere(newName: string, newKind: BoardListItemType["kind"], message: string) {
    await copy.mutateAsync({ id, name: newName, kind: newKind });
    toast.add({ type: "success", title: message });
    close();
  }

  async function createFromTemplate(newName: string) {
    const created = await copy.mutateAsync({ id, name: newName, kind: BoardKind.Board });
    close();
    router.push(`${routes.boards}/${created.id}`);
  }

  return (
    <Card as="li" className="relative transition-colors focus-within:border-primary hover:border-primary">
      <Row justify="between" wrap={false}>
        <Column gap="xs" minWidth="0" className="flex-1">
          <Card.Title as="h2" className="break-words">
            <Link href={`${routes.boards}/${id}`} className="outline-none after:absolute after:inset-0">
              {name}
            </Link>
          </Card.Title>
          <Card.Description>{t("library.changed", { date: format.dateTime(changedAt, "dateTime") })}</Card.Description>
        </Column>
        <Row wrap={false} className="relative">
          {kind === BoardKind.Template && (
            <Button
              variant="outline"
              size="sm"
              aria-label={t("use.openNamed", { name })}
              onClick={() => setDialog("use")}
            >
              {t("use.open")}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("library.actions", { name })}
              render={<Button variant="ghost" size="icon" />}
            >
              <EllipsisVerticalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setDialog("rename")}>
                <PencilIcon />
                {t("rename.open")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDialog("copy")}>
                <CopyIcon />
                {t("copy.open")}
              </DropdownMenuItem>
              {kind === BoardKind.Board && (
                <DropdownMenuItem onClick={() => setDialog("template")}>
                  <LayoutTemplateIcon />
                  {t("saveTemplate.open")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
                <Trash2Icon />
                {t("deletion.open")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Row>
      </Row>
      <BoardNameDialog
        isOpen={dialog === "rename"}
        onClose={close}
        title={t("rename.title")}
        defaultName={name}
        submitLabel={t("rename.submit")}
        onSubmit={(newName) => rename.mutateAsync({ id, name: newName })}
      />
      <BoardNameDialog
        isOpen={dialog === "copy"}
        onClose={close}
        title={t("copy.title")}
        defaultName={t("copy.name", { name }).slice(0, BOARD_NAME_MAX_LENGTH)}
        submitLabel={t("copy.submit")}
        onSubmit={(newName) => copyHere(newName, kind, t("copy.done"))}
      />
      <BoardNameDialog
        isOpen={dialog === "template"}
        onClose={close}
        title={t("saveTemplate.title")}
        description={t("saveTemplate.description")}
        defaultName={name}
        submitLabel={t("saveTemplate.submit")}
        onSubmit={(newName) => copyHere(newName, BoardKind.Template, t("saveTemplate.done"))}
      />
      <BoardNameDialog
        isOpen={dialog === "use"}
        onClose={close}
        title={t("use.title")}
        description={t("use.description")}
        defaultName={name}
        submitLabel={t("create.submit")}
        onSubmit={createFromTemplate}
      />
      <DeleteBoardDialog board={board} isOpen={dialog === "delete"} onClose={close} />
    </Card>
  );
}

"use client";

import { type BoardDtoType, BoardKind } from "@workspace/contract/board/board.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { cn } from "@workspace/design-system/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";
import * as Y from "yjs";
import { BoardCanvas } from "@/module/board/components/board-canvas";
import { BoardStatus } from "@/module/board/components/board-status";
import { ImageUploads } from "@/module/board/components/image-uploads";
import { useBoardSync } from "@/module/board/utils/use-board-sync";
import { useImageUploads } from "@/module/board/utils/use-image-uploads";
import { useErrorMessage } from "@/shared/error/use-error-message";

const CALM_LOOK = cn(
  "[&_.excalidraw]:[--color-primary:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-darker:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-darkest:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-hover:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-light:var(--accent)]!",
  "[&_.excalidraw]:[--color-surface-primary-container:var(--accent)]!",
  "[&_.excalidraw]:[--color-on-primary-container:var(--accent-foreground)]!",
  "[&_.excalidraw]:[--ui-font:var(--font-sans)]!",
  "[&_.sidebar-trigger]:hidden!",
);

const PHONE_TOOLBAR = "max-sm:[&_.App-toolbar-container_[class*=icon]]:size-6!";

const HIDDEN_CONTROLS = cn(
  "[&_.UserList]:hidden!",
  "[&_.UserList-Wrapper]:hidden!",
  "[&_[data-testid=toolbar-embeddable]]:hidden!",
  "[&_[data-testid=toolbar-laser]~*]:hidden!",
);

type BoardEditorProps = {
  board: BoardDtoType;
  content: Uint8Array;
  onReload: VoidFunction;
};

export function BoardEditor({ board, content, onReload }: BoardEditorProps) {
  const t = useTranslations("board.card");
  const toErrorMessage = useErrorMessage();
  const [doc] = useState(() => {
    const opened = new Y.Doc();
    if (content.byteLength > 0) {
      Y.applyUpdate(opened, content);
    }
    return opened;
  });
  const sync = useBoardSync(board.id, doc);
  const { upload, ...images } = useImageUploads(board.id);

  return (
    <Column className="flex-1">
      <Row justify="between">
        <Row gap="sm" minWidth="0">
          <Typography as="h1" variant="heading-md" className="min-w-0 break-words">
            {board.name}
          </Typography>
          {board.kind === BoardKind.Template && <Badge variant="secondary">{t("template")}</Badge>}
        </Row>
        <BoardStatus status={sync.status} />
      </Row>
      {sync.status === "rejected" && (
        <Banner
          variant="destructive"
          title={toErrorMessage(sync.error)}
          actions={
            <Button size="sm" variant="outline" onClick={onReload}>
              {t("reload")}
            </Button>
          }
        >
          {t("notSaved")}
        </Banner>
      )}
      <Column className="relative min-h-96 flex-1">
        <Column
          className={cn(
            "absolute inset-0 overflow-hidden rounded-lg border",
            CALM_LOOK,
            PHONE_TOOLBAR,
            HIDDEN_CONTROLS,
          )}
        >
          <BoardCanvas
            doc={doc}
            cursors={sync.cursors}
            isReadOnly={!board.canDraw || sync.status === "rejected"}
            onUpload={upload}
          />
        </Column>
        <ImageUploads {...images} />
      </Column>
    </Column>
  );
}

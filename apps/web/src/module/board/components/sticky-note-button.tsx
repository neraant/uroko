import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Button } from "@workspace/design-system/components/ui/button";
import { StickyNoteIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import { addStickyNote } from "@/module/board/utils/sticky-note";

type StickyNoteButtonProps = {
  getApi: () => ExcalidrawImperativeAPI | null;
  className?: string;
};

export function StickyNoteButton({ getApi, className }: StickyNoteButtonProps) {
  const t = useTranslations("board.tool");

  function handleClick({ currentTarget }: MouseEvent<HTMLButtonElement>) {
    const api = getApi();
    if (!api) {
      return;
    }
    flushSync(() => addStickyNote(api));
    // Excalidraw has no call that starts typing. In its editor Enter on a selected shape does.
    currentTarget
      .closest(".excalidraw")
      ?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  }

  return (
    <Button
      variant="outline"
      size="icon"
      className={className}
      aria-label={t("stickyNote")}
      title={t("stickyNote")}
      onClick={handleClick}
    >
      <StickyNoteIcon aria-hidden />
    </Button>
  );
}

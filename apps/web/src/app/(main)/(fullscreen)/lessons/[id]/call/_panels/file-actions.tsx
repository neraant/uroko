import { FileKind } from "@workspace/contract/file/file.type";
import { use } from "react";
import { InsertImageButton } from "@/module/board/components/insert-image-button";
import { ShowMaterialButton } from "@/module/call/components/show-material-button";
import { ShowPanelContext } from "@/module/call/utils/show-panel.context";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";

type FileActionsProps = {
  lessonId: string;
  file: ViewableFileType;
  onInsertImage: (fileId: string) => void;
};

export function FileActions({ lessonId, file, onInsertImage }: FileActionsProps) {
  const showPanel = use(ShowPanelContext);

  function insert() {
    onInsertImage(file.id);
    showPanel("board");
  }

  return (
    <>
      <ShowMaterialButton lessonId={lessonId} fileId={file.id} />
      {file.kind === FileKind.Image && <InsertImageButton onInsert={insert} />}
    </>
  );
}

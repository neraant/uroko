import { ShowMaterialButton } from "@/module/call/components/show-material-button";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";

export function renderFileActions(lessonId: string) {
  return function FileActions(file: ViewableFileType) {
    return <ShowMaterialButton key={file.id} lessonId={lessonId} fileId={file.id} />;
  };
}

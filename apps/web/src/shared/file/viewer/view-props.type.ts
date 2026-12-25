import type { ViewerFileType } from "@/shared/file/viewer/viewer-file.type";

export type ViewProps = {
  file: ViewerFileType;
  zoom: number;
  onReady: () => void;
  onError: () => void;
};

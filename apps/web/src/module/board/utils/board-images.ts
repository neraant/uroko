import { getDataURL } from "@excalidraw/excalidraw";
import type { FileId } from "@excalidraw/excalidraw/element/types";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { LoadedImageType } from "@/module/board/utils/board-image-loader";
import { getFileUrl } from "@/shared/file/file-url";

const SERVER_ERROR = 500;

export async function toBoardImage(id: string, content: Blob): Promise<BinaryFileData> {
  return {
    id: id as FileId,
    mimeType: content.type as BinaryFileData["mimeType"],
    dataURL: await getDataURL(content),
    created: Date.now(),
  };
}

export async function loadBoardImage(id: string): Promise<LoadedImageType<BinaryFileData>> {
  const response = await fetch(getFileUrl(id));
  if (response.status >= SERVER_ERROR) {
    throw new Error(`The image answered ${response.status}`);
  }
  return response.ok
    ? { status: "loaded", image: await toBoardImage(id, await response.blob()) }
    : { status: "unavailable" };
}

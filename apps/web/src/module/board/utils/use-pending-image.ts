import type { FileId } from "@excalidraw/excalidraw/element/types";
import type { BinaryFileData, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { type RefObject, useEffect, useEffectEvent } from "react";
import { loadBoardImage } from "@/module/board/utils/board-images";
import { fitSize } from "@/module/board/utils/fit-size";
import { placeInCenter } from "@/module/board/utils/place-element";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const VISIBLE_SHARE = 0.6;

export type PendingImageType = { fileId: string; onDone: VoidFunction };

type PendingImageOptionsType = {
  boardId: string;
  image: PendingImageType | undefined;
  isReady: boolean;
  apiRef: RefObject<ExcalidrawImperativeAPI | null>;
};

export function usePendingImage({ boardId, image, isReady, apiRef }: PendingImageOptionsType): void {
  const t = useTranslations("board.image");
  const toErrorMessage = useErrorMessage();
  const fileId = isReady ? image?.fileId : undefined;

  const finish = useEffectEvent((error?: unknown) => {
    if (error !== undefined) {
      toast.add({ title: t("notAdded"), description: toErrorMessage(error), type: "error" });
    }
    image?.onDone();
  });

  useEffect(() => {
    if (!fileId) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;

    async function insert(id: string): Promise<void> {
      await orpc.board.addImage.call({ id: boardId, fileId: id }, { signal });
      const loaded = await loadBoardImage(id);
      if (loaded.status === "unavailable") {
        throw new Error("The image is unavailable");
      }
      const size = await readSize(loaded.image);
      const api = apiRef.current;
      if (signal.aborted || !api) {
        return;
      }
      const { width, height, zoom } = api.getAppState();
      const limit = { width: (width / zoom.value) * VISIBLE_SHARE, height: (height / zoom.value) * VISIBLE_SHARE };
      api.addFiles([loaded.image]);
      placeInCenter(api, fitSize(size, limit), (place) => ({ type: "image", ...place, fileId: id as FileId }));
      finish();
    }

    insert(fileId).catch((error: unknown) => {
      if (!signal.aborted) {
        finish(error);
      }
    });
    return () => controller.abort();
  }, [boardId, fileId, apiRef]);
}

async function readSize({ dataURL }: BinaryFileData): Promise<{ width: number; height: number }> {
  const image = new Image();
  image.src = dataURL;
  await image.decode();
  return { width: image.naturalWidth, height: image.naturalHeight };
}

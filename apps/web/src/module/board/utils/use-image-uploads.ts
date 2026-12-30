import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toBoardImage } from "@/module/board/utils/board-images";
import { prepareImage } from "@/module/board/utils/prepare-image";
import { uploadFile } from "@/shared/file/upload-file";
import type { FileUploadType } from "@/shared/file/use-file-uploads";
import { orpc } from "@/shared/orpc/orpc.client";

type WaitingType = {
  controller: AbortController;
  resolve: (image: BinaryFileData) => void;
  reject: (error: Error) => void;
};

export function useImageUploads(boardId: string) {
  const t = useTranslations("board.image");
  const [uploads, setUploads] = useState<FileUploadType[]>([]);
  const waiting = useRef(new Map<string, WaitingType>());

  useEffect(() => {
    const { current } = waiting;
    return () => current.forEach(({ controller }) => controller.abort());
  }, []);

  const show = (upload: FileUploadType) =>
    setUploads((all) =>
      all.some(({ key }) => key === upload.key)
        ? all.map((shown) => (shown.key === upload.key ? upload : shown))
        : [...all, upload],
    );

  function forget(key: string): WaitingType | undefined {
    const upload = waiting.current.get(key);
    waiting.current.delete(key);
    setUploads((all) => all.filter((shown) => shown.key !== key));
    return upload;
  }

  async function send(key: string, file: File, signal: AbortSignal): Promise<void> {
    const showIfWaiting = (upload: FileUploadType) => {
      if (!signal.aborted) {
        show(upload);
      }
    };

    showIfWaiting({ key, file, status: "uploading", progress: 0 });
    try {
      const content = await prepareImage(file);
      const onProgress = (progress: number) => showIfWaiting({ key, file, status: "uploading", progress });
      const { id } = await uploadFile(content, { signal, onProgress });
      await orpc.board.addImage.call({ id: boardId, fileId: id }, { signal });
      const image = await toBoardImage(id, content);
      forget(key)?.resolve(image);
    } catch (error) {
      const isFinal = (error as { code?: unknown }).code === BoardErrorCode.ImageNotSupported;
      showIfWaiting({ key, file, status: isFinal ? "rejected" : "failed", error });
    }
  }

  return {
    uploads,
    upload: (file: File) =>
      new Promise<BinaryFileData>((resolve, reject) => {
        const key = crypto.randomUUID();
        const controller = new AbortController();
        waiting.current.set(key, { controller, resolve, reject });
        void send(key, file, controller.signal);
      }),
    retry: ({ key, file }: FileUploadType) => {
      const upload = waiting.current.get(key);
      if (upload) {
        void send(key, file, upload.controller.signal);
      }
    },
    remove: ({ key }: FileUploadType) => {
      const upload = forget(key);
      upload?.controller.abort();
      upload?.reject(new Error(t("notAdded")));
    },
  };
}

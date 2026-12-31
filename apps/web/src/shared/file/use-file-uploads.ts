import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { findFileProblem } from "@workspace/contract/file/file.type";
import { useEffect, useRef, useState } from "react";
import { uploadFile } from "@/shared/file/upload-file";

export type FileUploadType = { key: string; file: File } & (
  | { status: "uploading"; progress: number }
  | { status: "ready"; uploaded: FileDtoType }
  | { status: "failed"; error: unknown }
  | { status: "rejected"; error: unknown }
);

type UploadStateType = FileUploadType extends infer TUpload
  ? TUpload extends FileUploadType
    ? Omit<TUpload, "key" | "file">
    : never
  : never;

export function useFileUploads({ keepWhenHidden = false } = {}) {
  const [uploads, setUploads] = useState<FileUploadType[]>([]);
  const running = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const { current } = running;
    if (keepWhenHidden) {
      return;
    }
    return () => current.forEach((controller) => controller.abort());
  }, [keepWhenHidden]);

  const setState = (key: string, state: UploadStateType) =>
    setUploads((all) => all.map((upload) => (upload.key === key ? { key, file: upload.file, ...state } : upload)));

  async function send(key: string, file: File): Promise<void> {
    const controller = new AbortController();
    const { signal } = controller;
    const update = (state: UploadStateType) => {
      if (!signal.aborted) {
        setState(key, state);
      }
    };

    running.current.set(key, controller);
    update({ status: "uploading", progress: 0 });
    try {
      const onProgress = (progress: number) => update({ status: "uploading", progress });
      update({ status: "ready", uploaded: await uploadFile(file, { signal, onProgress }) });
    } catch (error) {
      update({ status: "failed", error });
    }
  }

  function add(files: File[]): void {
    const added = files.map((file): FileUploadType => {
      const code = findFileProblem(file);
      const state = code
        ? ({ status: "rejected", error: { code } } as const)
        : ({ status: "uploading", progress: 0 } as const);
      return { key: crypto.randomUUID(), file, ...state };
    });
    setUploads((all) => [...all, ...added]);
    for (const { key, file, status } of added) {
      if (status === "uploading") {
        void send(key, file);
      }
    }
  }

  function remove(key: string): void {
    running.current.get(key)?.abort();
    running.current.delete(key);
    setUploads((all) => all.filter((upload) => upload.key !== key));
  }

  function clear(): void {
    running.current.forEach((controller) => controller.abort());
    running.current.clear();
    setUploads([]);
  }

  return {
    uploads,
    files: uploads.flatMap((upload) => (upload.status === "ready" ? [upload.uploaded] : [])),
    isUploading: uploads.some(({ status }) => status === "uploading"),
    add,
    retry: ({ key, file }: FileUploadType) => void send(key, file),
    remove,
    clear,
  };
}

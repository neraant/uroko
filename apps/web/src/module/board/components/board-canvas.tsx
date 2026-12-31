"use client";

import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import type {
  BinaryFileData,
  BinaryFiles,
  Collaborator,
  ExcalidrawImperativeAPI,
  ExcalidrawProps,
  SocketId,
  UIOptions,
} from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NamedBoardCursorType } from "@workspace/contract/board/board.schema";
import type * as Y from "yjs";
import { StickyNoteButton } from "@/module/board/components/sticky-note-button";
import { BoardBinding } from "@/module/board/utils/board-binding";
import type { BoardCursors } from "@/module/board/utils/board-cursors";
import { BoardImageLoader } from "@/module/board/utils/board-image-loader";
import { loadBoardImage } from "@/module/board/utils/board-images";
import { type PendingImageType, usePendingImage } from "@/module/board/utils/use-pending-image";
import { createExcalidrawScene } from "@/module/board/utils/excalidraw-scene";
import "@excalidraw/excalidraw/index.css";

const LANGUAGE_CODES = { en: "en", ru: "ru-RU" } as const;

const UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    changeViewBackgroundColor: false,
    export: false,
    loadScene: false,
    saveAsImage: false,
    saveToActiveFile: false,
    toggleTheme: false,
  },
};

Object.assign(window, { EXCALIDRAW_ASSET_PATH: "/excalidraw/" });

// Excalidraw opens a link in the same tab if our address occurs anywhere in it.
const openInNewTab: ExcalidrawProps["onLinkOpen"] = ({ link }, event) => {
  event.preventDefault();
  if (link && URL.canParse(link, window.location.origin)) {
    const { protocol, href } = new URL(link, window.location.origin);
    if (protocol === "https:" || protocol === "http:") {
      window.open(href, "_blank", "noopener,noreferrer");
    }
  }
};

const toCollaborators = (cursors: NamedBoardCursorType[]) =>
  new Map(
    cursors.map(({ tabId, name, pointer }): [SocketId, Collaborator] => [
      tabId as SocketId,
      {
        username: name,
        pointer: pointer ?? undefined,
        button: pointer?.isPressed ? "down" : "up",
      },
    ]),
  );

const findMissingImages = (elements: readonly ExcalidrawElement[], files: BinaryFiles): string[] =>
  elements.flatMap((element) =>
    element.type === "image" && element.fileId && !element.isDeleted && !files[element.fileId] ? [element.fileId] : [],
  );

type BoardCanvasProps = {
  boardId: string;
  doc: Y.Doc;
  cursors: BoardCursors;
  isReadOnly: boolean;
  pendingImage?: PendingImageType;
  onUpload: (file: File) => Promise<BinaryFileData>;
};

export function BoardCanvas({ boardId, doc, cursors, isReadOnly, pendingImage, onUpload }: BoardCanvasProps) {
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const apiRef = useRef<ExcalidrawImperativeAPI>(null);
  const bindingRef = useRef<BoardBinding>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const imageLoaderRef = useRef<BoardImageLoader<BinaryFileData>>(null);

  // Shown again after <Activity> hid it, Excalidraw reports changes before its loading is over, and then erases them.
  const [showing, setShowing] = useState(0);
  useLayoutEffect(() => () => setShowing((count) => count + 1), []);

  // A layout effect is cleaned up before Excalidraw clears its scene, so the last changes still reach the document.
  useLayoutEffect(() => {
    const flush = () => bindingRef.current?.flush();
    // Runs before the check for unsent changes, which listens without `capture`.
    window.addEventListener("beforeunload", flush, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", flush, { capture: true });
      bindingRef.current?.destroy();
      bindingRef.current = null;
      setIsLoaded(false);
      imageLoaderRef.current?.close();
      imageLoaderRef.current = null;
    };
  }, [doc]);

  useEffect(() => {
    if (bindingRef.current) {
      bindingRef.current.isReadOnly = isReadOnly;
    }
  }, [isReadOnly]);

  useEffect(
    () => cursors.watch((others) => apiRef.current?.updateScene({ collaborators: toCollaborators(others) })),
    [cursors],
  );

  usePendingImage({ boardId, image: pendingImage, isReady: isLoaded && !isReadOnly, apiRef });

  async function addImage(file: File): Promise<BinaryFileData> {
    const image = await onUpload(file);
    apiRef.current?.addFiles([image]);
    return image;
  }

  const reuploadImagesFromOtherBoards: ExcalidrawProps["onPaste"] = async (data) => {
    const known = apiRef.current?.getFiles() ?? {};
    const foreign = Object.values(data.files ?? {}).filter(({ id }) => !known[id]);
    try {
      const adopted = await Promise.all(
        foreign.map(async ({ id, dataURL }) => {
          const content = await (await fetch(dataURL)).blob();
          return [id, (await addImage(new File([content], "image", { type: content.type }))).id] as const;
        }),
      );
      const newIds = new Map(adopted);
      data.elements = data.elements?.map((element) =>
        element.type === "image" && element.fileId
          ? { ...element, fileId: newIds.get(element.fileId) ?? element.fileId }
          : element,
      );
      return true;
    } catch {
      return false;
    }
  };

  // Excalidraw reports the first change when its own loading is over. Anything shown earlier would be erased.
  function handleChange(elements: readonly ExcalidrawElement[], _state: unknown, files: BinaryFiles) {
    imageLoaderRef.current ??= new BoardImageLoader(loadBoardImage, (image) => apiRef.current?.addFiles([image]));
    imageLoaderRef.current.request(findMissingImages(elements, files));
    if (bindingRef.current) {
      bindingRef.current.schedule();
    } else if (apiRef.current) {
      bindingRef.current = new BoardBinding(doc, createExcalidrawScene(apiRef.current), isReadOnly);
      setIsLoaded(true);
      apiRef.current.scrollToContent(undefined, { fitToViewport: false });
    }
  }

  return (
    <Excalidraw
      key={showing}
      excalidrawAPI={(api) => {
        apiRef.current = api;
      }}
      onChange={handleChange}
      onPointerUpdate={({ pointer, button }) => cursors.move({ ...pointer, isPressed: button === "down" })}
      generateIdForFile={async (file) => (await addImage(file)).id}
      onPaste={reuploadImagesFromOtherBoards}
      renderTopRightUI={(isMobile) =>
        isReadOnly ? null : (
          <StickyNoteButton getApi={() => apiRef.current} className={isMobile ? "absolute top-14 left-0" : undefined} />
        )
      }
      onLinkOpen={openInNewTab}
      viewModeEnabled={isReadOnly}
      langCode={LANGUAGE_CODES[locale]}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      UIOptions={UI_OPTIONS}
      aiEnabled={false}
      validateEmbeddable={false}
    >
      <MainMenu>
        <MainMenu.DefaultItems.SearchMenu />
        <MainMenu.DefaultItems.Help />
        <MainMenu.DefaultItems.ClearCanvas />
      </MainMenu>
    </Excalidraw>
  );
}

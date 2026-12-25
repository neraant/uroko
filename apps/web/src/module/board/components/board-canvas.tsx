"use client";

import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, UIOptions } from "@excalidraw/excalidraw/types";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useLayoutEffect, useRef } from "react";
import type * as Y from "yjs";
import { BoardBinding } from "@/module/board/utils/board-binding";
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
  tools: { image: false },
};

Object.assign(window, { EXCALIDRAW_ASSET_PATH: "/excalidraw/" });

type BoardCanvasProps = {
  doc: Y.Doc;
  isReadOnly: boolean;
};

export function BoardCanvas({ doc, isReadOnly }: BoardCanvasProps) {
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const apiRef = useRef<ExcalidrawImperativeAPI>(null);
  const bindingRef = useRef<BoardBinding>(null);

  // A layout effect is cleaned up before Excalidraw clears its scene, so the last changes still reach the document.
  useLayoutEffect(() => {
    const flush = () => bindingRef.current?.flush();
    // Runs before the check for unsent changes, which listens without `capture`.
    window.addEventListener("beforeunload", flush, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", flush, { capture: true });
      bindingRef.current?.destroy();
      bindingRef.current = null;
    };
  }, [doc]);

  // Excalidraw reports the first change when its own loading is over. Anything shown earlier would be erased.
  function handleChange() {
    if (bindingRef.current) {
      bindingRef.current.schedule();
    } else if (apiRef.current) {
      bindingRef.current = new BoardBinding(doc, createExcalidrawScene(apiRef.current));
      apiRef.current.scrollToContent(undefined, { fitToViewport: false });
    }
  }

  return (
    <Excalidraw
      excalidrawAPI={(api) => {
        apiRef.current = api;
      }}
      onChange={handleChange}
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

import { bumpVersion, CaptureUpdateAction, restoreElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { BoardSceneType } from "@/module/board/utils/board-binding";

export function createExcalidrawScene(api: ExcalidrawImperativeAPI): BoardSceneType {
  return {
    getElements: () => api.getSceneElementsIncludingDeleted(),
    getBusyIds: () => {
      const { editingTextElement, resizingElement, newElement, multiElement } = api.getAppState();
      const busy = [editingTextElement, resizingElement, newElement, multiElement];
      return new Set(busy.flatMap((element) => element?.id ?? []));
    },
    restore: (element, current) => {
      const [restored] = restoreElements([element], null);
      return restored && bumpVersion(restored, current?.version);
    },
    show: (elements) => api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER }),
  };
}

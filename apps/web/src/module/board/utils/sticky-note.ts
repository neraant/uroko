import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { placeInCenter } from "@/module/board/utils/place-element";

const NOTE_SIZE = 200;
const NOTE_COLOR = "#ffec99";

export function addStickyNote(api: ExcalidrawImperativeAPI): void {
  placeInCenter(api, { width: NOTE_SIZE, height: NOTE_SIZE }, (place) => ({
    type: "rectangle",
    ...place,
    backgroundColor: NOTE_COLOR,
    strokeColor: "transparent",
    fillStyle: "solid",
    roughness: 0,
  }));
}

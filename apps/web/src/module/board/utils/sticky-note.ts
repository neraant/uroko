import { CaptureUpdateAction, convertToExcalidrawElements, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

const NOTE_SIZE = 200;
const NOTE_COLOR = "#ffec99";
const STEP = 24;

export function addStickyNote(api: ExcalidrawImperativeAPI): void {
  const state = api.getAppState();
  const center = viewportCoordsToSceneCoords(
    { clientX: state.offsetLeft + state.width / 2, clientY: state.offsetTop + state.height / 2 },
    state,
  );
  const position = { x: center.x - NOTE_SIZE / 2, y: center.y - NOTE_SIZE / 2 };
  const elements = api.getSceneElements();
  while (elements.some(({ x, y }) => x === position.x && y === position.y)) {
    position.x += STEP;
    position.y += STEP;
  }

  const [note] = convertToExcalidrawElements([
    {
      type: "rectangle",
      ...position,
      width: NOTE_SIZE,
      height: NOTE_SIZE,
      backgroundColor: NOTE_COLOR,
      strokeColor: "transparent",
      fillStyle: "solid",
      roughness: 0,
    },
  ]);
  if (note) {
    api.setActiveTool({ type: "selection" });
    api.updateScene({
      elements: [...api.getSceneElementsIncludingDeleted(), note],
      appState: { selectedElementIds: { [note.id]: true } },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  }
}

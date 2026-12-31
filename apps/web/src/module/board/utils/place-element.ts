import { CaptureUpdateAction, convertToExcalidrawElements, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

type SkeletonType = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];
type SizeType = { width: number; height: number };

const STEP = 24;

export function placeInCenter(
  api: ExcalidrawImperativeAPI,
  { width, height }: SizeType,
  create: (place: SizeType & { x: number; y: number }) => SkeletonType,
): void {
  const state = api.getAppState();
  const center = viewportCoordsToSceneCoords(
    { clientX: state.offsetLeft + state.width / 2, clientY: state.offsetTop + state.height / 2 },
    state,
  );
  const position = { x: center.x - width / 2, y: center.y - height / 2 };
  const elements = api.getSceneElements();
  while (elements.some(({ x, y }) => x === position.x && y === position.y)) {
    position.x += STEP;
    position.y += STEP;
  }

  const [element] = convertToExcalidrawElements([create({ ...position, width, height })]);
  if (element) {
    api.setActiveTool({ type: "selection" });
    api.updateScene({
      elements: [...api.getSceneElementsIncludingDeleted(), element],
      appState: { selectedElementIds: { [element.id]: true } },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  }
}

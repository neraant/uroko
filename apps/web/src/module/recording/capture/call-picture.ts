import { type BoxType, fitInside, gridLayout, screenLayout } from "@/module/recording/capture/call-layout";
import { type CallParticipantType } from "@/module/recording/capture/call-participant.type";
import { createTrackVideos } from "@/module/recording/capture/track-videos";

const FRAME = { x: 0, y: 0, width: 1280, height: 720 };
const GAP = 4;
const BACKGROUND = "#111113";
const TILE = "#27272a";
const TEXT = "#fafafa";
const FONT_FAMILY = "system-ui, sans-serif";

type CallPictureType = {
  canvas: HTMLCanvasElement;
  update: (participants: CallParticipantType[]) => void;
  draw: () => void;
  close: () => void;
};

export function createCallPicture(): CallPictureType {
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.width;
  canvas.height = FRAME.height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("The browser gave no 2D canvas");

  const videos = createTrackVideos();
  let participants: CallParticipantType[] = [];

  function update(next: CallParticipantType[]) {
    participants = next;
    videos.update(next.flatMap(({ camera, screen }) => [camera, screen]).filter((track) => track !== null));
  }

  function draw() {
    if (!context) return;
    context.fillStyle = BACKGROUND;
    context.fillRect(FRAME.x, FRAME.y, FRAME.width, FRAME.height);

    const screen = participants
      .map((participant) => participant.screen && videos.findPlayingVideo(participant.screen))
      .find(Boolean);
    if (!screen) {
      drawTiles(context, gridLayout(participants.length, FRAME));
      return;
    }

    const layout = screenLayout(participants.length, FRAME);
    drawVideo(context, screen, layout.screen);
    drawTiles(context, layout.tiles);
  }

  function drawTiles(target: CanvasRenderingContext2D, boxes: BoxType[]) {
    participants.forEach((participant, index) => {
      const box = boxes[index];
      if (!box) return;
      const tile = { x: box.x + GAP, y: box.y + GAP, width: box.width - 2 * GAP, height: box.height - 2 * GAP };
      target.fillStyle = TILE;
      target.fillRect(tile.x, tile.y, tile.width, tile.height);

      const video = participant.camera && videos.findPlayingVideo(participant.camera);
      if (video) drawVideo(target, video, tile);
      drawName(target, participant.name, tile, video ? "corner" : "center");
    });
  }

  return { canvas, update, draw, close: videos.close };
}

function drawVideo(context: CanvasRenderingContext2D, video: HTMLVideoElement, box: BoxType) {
  const { x, y, width, height } = fitInside({ width: video.videoWidth, height: video.videoHeight }, box);
  context.drawImage(video, x, y, width, height);
}

function drawName(context: CanvasRenderingContext2D, name: string, tile: BoxType, place: "corner" | "center") {
  const size = Math.max(14, Math.round(tile.height / (place === "corner" ? 24 : 10)));
  const padding = size / 2;
  context.save();
  context.beginPath();
  context.rect(tile.x, tile.y, tile.width, tile.height);
  context.clip();
  context.font = `${size}px ${FONT_FAMILY}`;
  context.textBaseline = "middle";

  const width = Math.min(context.measureText(name).width, tile.width - 2 * padding);
  const x = place === "corner" ? tile.x + padding : tile.x + (tile.width - width) / 2;
  const y = place === "corner" ? tile.y + tile.height - size : tile.y + tile.height / 2;
  if (place === "corner") {
    context.fillStyle = "rgb(0 0 0 / 60%)";
    context.fillRect(tile.x, y - size, width + 2 * padding, 2 * size);
  }
  context.fillStyle = TEXT;
  context.fillText(name, x, y, width);
  context.restore();
}

import { BoardErrorCode } from "@workspace/contract/board/board.error-code";

const MAX_SIDE = 2000;
const MAX_BYTES = 4 * 1024 * 1024;
const QUALITY = 0.9;

const EXTENSIONS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/gif", "gif"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

export async function prepareImage(file: File): Promise<File> {
  const image = await openImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const isFine = scale === 1 && file.size <= MAX_BYTES && EXTENSIONS.has(file.type);
  const content = isFine ? file : await redraw(image, scale);
  return new File([content], `image.${EXTENSIONS.get(content.type)}`, { type: content.type });
}

async function openImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw notSupported();
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function redraw(image: HTMLImageElement, scale: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  // Safari cannot write WebP and returns PNG.
  const content = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
  if (!content) {
    throw notSupported();
  }
  return content;
}

const notSupported = () =>
  Object.assign(new Error("The image cannot be opened"), { code: BoardErrorCode.ImageNotSupported });

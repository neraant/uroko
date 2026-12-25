export type BoxType = { x: number; y: number; width: number; height: number };

const TILES_PER_SIDE_COLUMN = 6;

export function gridLayout(count: number, frame: BoxType): BoxType[] {
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const width = frame.width / columns;
  const height = frame.height / rows;

  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const indent = (frame.width - inRow * width) / 2;
    return { x: frame.x + indent + (index % columns) * width, y: frame.y + row * height, width, height };
  });
}

export function screenLayout(count: number, frame: BoxType): { screen: BoxType; tiles: BoxType[] } {
  const height = frame.height / TILES_PER_SIDE_COLUMN;
  const width = (height * 16) / 9;
  const columns = Math.ceil(count / TILES_PER_SIDE_COLUMN);
  const sideX = frame.x + frame.width - columns * width;

  return {
    screen: { ...frame, width: sideX - frame.x },
    tiles: Array.from({ length: count }, (_, index) => ({
      x: sideX + Math.floor(index / TILES_PER_SIDE_COLUMN) * width,
      y: frame.y + (index % TILES_PER_SIDE_COLUMN) * height,
      width,
      height,
    })),
  };
}

export function fitInside(content: { width: number; height: number }, box: BoxType): BoxType {
  const scale = Math.min(box.width / content.width, box.height / content.height);
  const width = content.width * scale;
  const height = content.height * scale;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

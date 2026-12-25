import { useId } from "react";

const SCALE = 48;
const RADIUS = SCALE / 2;
const ROW_COLORS = [
  ["var(--mint)", "var(--sky)", "var(--mint)", "var(--sky)"],
  ["var(--sun)", "var(--coral)", "var(--pink)", "var(--coral)"],
  ["var(--sidebar)", "var(--sidebar)", "var(--sidebar)", "var(--sidebar)"],
];
const TILE_WIDTH = SCALE * 4;
const HEIGHT = RADIUS * ROW_COLORS.length;

export function ScalesEdge() {
  const patternId = useId();

  return (
    <svg aria-hidden="true" width="100%" height={HEIGHT} className="block">
      <pattern id={patternId} width={TILE_WIDTH} height={HEIGHT} patternUnits="userSpaceOnUse">
        {ROW_COLORS.map((colors, index) => {
          const top = (ROW_COLORS.length - 1 - index) * RADIUS;
          const shift = (index % 2) * RADIUS;
          return [...colors, colors[0]].map((color, column) => (
            <path
              key={`${index}:${column}`}
              d={`M${column * SCALE - shift} 0V${top}a${RADIUS} ${RADIUS} 0 0 0 ${SCALE} 0V0Z`}
              fill={color}
            />
          ));
        })}
      </pattern>
      <rect width="100%" height={HEIGHT} fill={`url(#${patternId})`} />
    </svg>
  );
}

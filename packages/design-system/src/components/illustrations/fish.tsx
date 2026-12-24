import { useId } from "react";

const FISH_COLOR = {
  coral: { body: "var(--coral)", scales: ["var(--coral)", "var(--sun)", "var(--pink)"] },
  mint: { body: "var(--mint)", scales: ["var(--mint)", "var(--sky)", "var(--sun)"] },
  pink: { body: "var(--pink)", scales: ["var(--pink)", "var(--coral)", "var(--sun)"] },
  sun: { body: "var(--sun)", scales: ["var(--sun)", "var(--coral)", "var(--mint)"] },
} as const;

const SCALE_ROWS = [-24, -12, 0, 12, 24];
const SCALE_COLUMNS = [-42, -33, -24, -15, -6, 3];

type FishColorType = keyof typeof FISH_COLOR;
type FishMoodType = "happy" | "asleep" | "surprised" | "studious";

type FishProps = {
  x: number;
  y: number;
  size?: number;
  color?: FishColorType;
  mood?: FishMoodType;
  facing?: "left" | "right";
  tilt?: number;
  className?: string;
};

function FishFace({ mood }: { mood: FishMoodType }) {
  if (mood === "asleep") {
    return (
      <g fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round">
        <path d="M13 -5q7 6 14 0" />
        <path d="M31 9q3 2 6 0" />
      </g>
    );
  }

  return (
    <>
      <circle cx="20" cy="-7" r="10" fill="white" />
      <circle cx="22.5" cy="-6" r={mood === "surprised" ? 4 : 5.5} fill="var(--ink)" />
      <circle cx="24.5" cy="-8.5" r="1.8" fill="white" />
      {mood === "studious" && (
        <g fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round">
          <circle cx="20" cy="-7" r="12" />
          <path d="M32 -8l7 -1M8 -8l-11 -3" />
        </g>
      )}
      {mood === "surprised" ? (
        <ellipse cx="33" cy="9" rx="3.5" ry="4.5" fill="var(--ink)" />
      ) : (
        <path d="M25 9q6 6 12 -1" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      )}
    </>
  );
}

export function Fish({
  x,
  y,
  size = 1,
  color = "coral",
  mood = "happy",
  facing = "right",
  tilt = 0,
  className,
}: FishProps) {
  const clipId = useId();
  const { body, scales } = FISH_COLOR[color];
  const flip = facing === "left" ? -size : size;

  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${flip} ${size})`}>
      <g className={className}>
        <path
          d="M-34 0C-48 -10 -54 -28 -68 -24C-76 -21 -72 -8 -64 0C-72 8 -76 21 -68 24C-54 28 -48 10 -34 0Z"
          fill={scales[1]}
        />
        <path d="M-20 -24C-14 -44 8 -46 18 -38C12 -34 12 -28 14 -24Z" fill={scales[1]} />
        <path d="M-10 25C-14 38 -2 43 8 38C4 34 6 30 8 26Z" fill={scales[1]} />
        <clipPath id={clipId}>
          <ellipse rx="43" ry="31" />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect x="-43" y="-31" width="86" height="62" fill={body} />
          {SCALE_COLUMNS.flatMap((column, columnIndex) =>
            SCALE_ROWS.map((row, rowIndex) => (
              <circle
                key={`${column}:${row}`}
                cx={column}
                cy={row + (columnIndex % 2) * 6}
                r="8"
                fill={scales[(columnIndex * 2 + rowIndex) % scales.length]}
                stroke="var(--ink)"
                strokeOpacity="0.14"
                strokeWidth="1.5"
              />
            )),
          )}
          <circle cx="29" cy="0" r="33" fill={body} />
        </g>
        <path
          d="M-2 6C-16 4 -22 12 -20 20C-10 24 0 18 2 12Z"
          fill={body}
          stroke="var(--ink)"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
        <FishFace mood={mood} />
      </g>
    </g>
  );
}

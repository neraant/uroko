import { Fish } from "@workspace/design-system/components/illustrations/fish";
import { cn } from "@workspace/design-system/lib/utils";
import type { ComponentProps } from "react";

type IllustrationProps = Omit<ComponentProps<"svg">, "children" | "viewBox">;

const LINE = {
  fill: "none",
  stroke: "var(--illustration-line)",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Scene({ className, children, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      data-slot="illustration"
      viewBox="0 0 240 180"
      aria-hidden="true"
      className={cn("h-auto w-60 max-w-full", className)}
      {...props}
    >
      <path
        d="M22 96C14 50 58 18 112 20C170 14 226 42 222 96C224 142 176 162 122 160C66 164 26 144 22 96Z"
        fill="var(--illustration-water)"
      />
      {children}
    </svg>
  );
}

function Bubbles({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="var(--illustration-paper)" stroke="var(--sky)" strokeWidth="2.5">
      <circle r="6" className="animate-rise" />
      <circle cx="11" cy="-14" r="4" className="animate-rise [animation-delay:1.2s]" />
      <circle cx="-2" cy="-25" r="3" className="animate-rise [animation-delay:2.2s]" />
    </g>
  );
}

export function WelcomeIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <rect x="120" y="34" width="86" height="62" rx="8" fill="var(--primary)" />
      <path d="M134 54q8 -10 16 0t16 0t16 0M134 74h34" {...LINE} stroke="var(--primary-foreground)" />
      <Fish x={80} y={78} size={1.05} mood="studious" className="animate-bob" />
      <path d="M118 88L134 76" {...LINE} strokeWidth="4" stroke="var(--sun)" />
      <Fish x={92} y={138} size={0.38} color="mint" />
      <Fish x={136} y={132} size={0.38} color="sun" />
      <Fish x={180} y={138} size={0.38} color="pink" />
    </Scene>
  );
}

export function StudentsIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <Fish x={94} y={90} className="animate-bob" />
      <g fill="none" stroke="var(--illustration-line)" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="5 5">
        <ellipse cx="172" cy="62" rx="17" ry="12" />
        <path d="M189 62l12 -8v16z" />
        <ellipse cx="184" cy="98" rx="17" ry="12" />
        <path d="M201 98l12 -8v16z" />
        <ellipse cx="164" cy="132" rx="17" ry="12" />
        <path d="M181 132l12 -8v16z" />
      </g>
      <Bubbles x={146} y={66} />
    </Scene>
  );
}

export function ScheduleIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <rect x="98" y="36" width="106" height="100" rx="12" fill="var(--illustration-paper)" />
      <path d="M98 60V48a12 12 0 0 1 12 -12h82a12 12 0 0 1 12 12v12z" fill="var(--primary)" />
      <path d="M124 28v14M178 28v14" {...LINE} strokeWidth="5" />
      {[72, 92, 112].flatMap((y, row) =>
        [108, 131, 154, 177].map((x, column) => (
          <rect
            key={`${x}:${y}`}
            x={x}
            y={y}
            width="17"
            height="14"
            rx="4"
            fill={row === 1 && column === 2 ? "var(--sun)" : "var(--illustration-water)"}
          />
        )),
      )}
      <Fish x={72} y={106} size={0.9} mood="surprised" tilt={-8} className="animate-bob" />
    </Scene>
  );
}

export function HomeworkIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <Fish x={114} y={74} mood="studious" tilt={10} className="animate-bob" />
      <path
        d="M122 118C108 106 84 104 62 110V148C84 142 108 144 122 156C136 144 160 142 182 148V110C160 104 136 106 122 118Z"
        fill="var(--primary)"
      />
      <path
        d="M122 114C108 102 88 101 70 105V139C88 136 108 138 122 150C136 138 156 136 174 139V105C156 101 136 102 122 114Z"
        fill="var(--illustration-paper)"
      />
      <path d="M122 114V150" {...LINE} stroke="var(--ink)" strokeWidth="2.5" />
      <path d="M82 116q14 -1 28 7M82 127q14 -1 28 7M162 116q-14 -1 -28 7" {...LINE} stroke="var(--sky)" />
      <path d="M140 134l6 5l12 -13" {...LINE} stroke="var(--coral)" strokeWidth="4" />
    </Scene>
  );
}

export function ChatIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <Fish x={70} y={112} size={0.8} className="animate-bob" />
      <Fish x={178} y={120} size={0.7} color="mint" facing="left" />
      <path
        d="M62 34h62a12 12 0 0 1 12 12v18a12 12 0 0 1 -12 12h-22l-10 10v-10h-30a12 12 0 0 1 -12 -12v-18a12 12 0 0 1 12 -12z"
        fill="var(--illustration-paper)"
      />
      <path
        d="M154 54h40a10 10 0 0 1 10 10v14a10 10 0 0 1 -10 10h-14l-8 9v-9h-18a10 10 0 0 1 -10 -10v-14a10 10 0 0 1 10 -10z"
        fill="var(--sun)"
      />
      <path d="M66 50h52M66 61h32" {...LINE} stroke="var(--sky)" strokeWidth="4" />
      <g fill="var(--ink)">
        <circle cx="164" cy="71" r="3.5" />
        <circle cx="175" cy="71" r="3.5" />
        <circle cx="186" cy="71" r="3.5" />
      </g>
    </Scene>
  );
}

export function FilesIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path d="M64 66a10 10 0 0 1 10 -10h28l12 12h54a10 10 0 0 1 10 10v58h-114z" fill="var(--primary)" />
      <rect
        x="82"
        y="44"
        width="50"
        height="64"
        rx="6"
        fill="var(--illustration-paper)"
        transform="rotate(-8 107 76)"
      />
      <path d="M92 64l26 -4M94 76l26 -4" {...LINE} stroke="var(--sky)" strokeWidth="4" />
      <Fish x={150} y={78} size={0.72} color="pink" tilt={-24} mood="surprised" />
      <path
        d="M52 92h134a8 8 0 0 1 8 9l-6 38a10 10 0 0 1 -10 8h-116a10 10 0 0 1 -10 -8l-8 -38a8 8 0 0 1 8 -9z"
        fill="var(--sun)"
      />
      <path d="M104 120q8 -8 16 0t16 0" {...LINE} stroke="var(--ink)" />
    </Scene>
  );
}

export function PaymentsIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path d="M82 36h76v104l-10 -8l-9 8l-10 -8l-9 8l-10 -8l-9 8l-10 -8l-9 8z" fill="var(--illustration-paper)" />
      <path d="M96 58h48M96 74h48M96 90h28" {...LINE} stroke="var(--sky)" strokeWidth="4" />
      <path d="M96 112h20M132 112h12" {...LINE} stroke="var(--ink)" strokeWidth="4" />
      <g stroke="var(--ink)" strokeOpacity="0.25" strokeWidth="2" fill="var(--sun)">
        <ellipse cx="172" cy="138" rx="24" ry="9" />
        <ellipse cx="172" cy="129" rx="24" ry="9" />
        <ellipse cx="172" cy="120" rx="24" ry="9" />
      </g>
    </Scene>
  );
}

export function BoardIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path d="M92 134l-12 22M188 134l12 22" {...LINE} strokeWidth="5" />
      <rect x="72" y="34" width="136" height="102" rx="10" fill="var(--illustration-paper)" />
      <rect x="72" y="34" width="136" height="102" rx="10" {...LINE} stroke="var(--primary)" strokeWidth="5" />
      <circle cx="172" cy="66" r="14" {...LINE} stroke="var(--mint)" strokeWidth="5" />
      <path d="M150 116l18 -24l18 24z" {...LINE} stroke="var(--pink)" strokeWidth="5" />
      <path d="M92 60q10 -14 20 0t20 0" {...LINE} stroke="var(--coral)" strokeWidth="5" />
      <Fish x={70} y={112} size={0.8} className="animate-bob" />
      <path d="M104 116l22 -20" {...LINE} stroke="var(--sun)" strokeWidth="8" />
      <path d="M126 96l5 -4" {...LINE} stroke="var(--ink)" strokeWidth="5" />
    </Scene>
  );
}

export function NotificationsIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path d="M44 128q19 -14 38 0t38 0t38 0t38 0v14q-76 30 -152 0z" fill="var(--mint)" />
      <Fish x={112} y={102} mood="asleep" tilt={-4} className="animate-bob" />
      <path d="M158 74h12l-12 14h12M176 52h16l-16 18h16" {...LINE} strokeWidth="4" />
    </Scene>
  );
}

export function SearchIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path d="M152 114l30 28" {...LINE} strokeWidth="13" stroke="var(--primary)" />
      <circle cx="122" cy="84" r="46" fill="var(--illustration-paper)" />
      <Fish x={124} y={86} size={0.72} mood="surprised" />
      <circle cx="122" cy="84" r="46" {...LINE} stroke="var(--primary)" strokeWidth="8" />
      <path d="M92 74a32 32 0 0 1 18 -18" {...LINE} stroke="var(--sky)" strokeWidth="4" />
    </Scene>
  );
}

export function RecordingsIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <rect x="56" y="40" width="128" height="88" rx="14" fill="var(--primary)" />
      <rect x="66" y="50" width="108" height="68" rx="8" fill="var(--illustration-paper)" />
      <Fish x={122} y={84} size={0.68} color="sun" />
      <path d="M104 128v14M136 128v14M88 144h64" {...LINE} strokeWidth="5" />
      <circle cx="184" cy="42" r="13" fill="var(--coral)" />
      <circle cx="184" cy="42" r="5" fill="var(--ink)" />
    </Scene>
  );
}

export function NotFoundIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path
        d="M76 52C52 72 48 118 78 144H146C176 118 172 72 148 52Z"
        fill="var(--illustration-paper)"
        fillOpacity="0.75"
      />
      <path d="M62 92q12 -9 25 0t25 0t25 0t25 0C166 116 160 132 146 144H78C64 132 58 116 62 92Z" fill="var(--sky)" />
      <path d="M72 52h80M76 52C52 72 48 118 78 144H146C176 118 172 72 148 52" {...LINE} strokeWidth="4" />
      <Fish x={194} y={62} size={0.6} tilt={-28} mood="surprised" className="animate-bob" />
      <path d="M158 74q-6 -28 14 -34" {...LINE} strokeDasharray="2 8" />
      <path d="M100 140c0 -16 -8 -18 -2 -30M112 140c0 -12 8 -14 4 -24" {...LINE} stroke="var(--mint)" strokeWidth="5" />
    </Scene>
  );
}

export function ErrorIllustration(props: IllustrationProps) {
  return (
    <Scene {...props}>
      <path d="M22 104C56 104 62 128 88 112C98 106 96 92 104 88" {...LINE} strokeWidth="5" />
      <path d="M218 78C190 78 188 56 166 66C152 72 154 82 146 86" {...LINE} strokeWidth="5" />
      <rect x="98" y="74" width="22" height="26" rx="6" transform="rotate(-18 109 87)" fill="var(--primary)" />
      <path d="M119 78l10 -3M123 90l10 -3" {...LINE} strokeWidth="4" />
      <rect x="140" y="72" width="22" height="26" rx="6" transform="rotate(-18 151 85)" fill="var(--sky)" />
    </Scene>
  );
}

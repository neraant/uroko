import { Fish } from "@workspace/design-system/components/illustrations/fish";
import { cn } from "@workspace/design-system/lib/utils";
import { BookOpenCheck, CalendarDays, type LucideIcon, MessageCircle, PenTool, Video, Wallet } from "lucide-react";

type BubbleProps = { x: number; y: number; radius: number; color: string; icon: LucideIcon; className?: string };

function Bubble({ x, y, radius, color, icon: Icon, className }: BubbleProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cn("animate-bob", className)}>
        <circle r={radius} fill={color} />
        <path
          d={`M${-radius * 0.68} ${-radius * 0.2}a${radius * 0.7} ${radius * 0.7} 0 0 1 ${radius * 0.42} ${-radius * 0.46}`}
          fill="none"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <Icon x={-radius / 2} y={-radius / 2} size={radius} color="var(--ink)" strokeWidth={2.25} />
      </g>
    </g>
  );
}

export function HeroScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 440" aria-hidden="true" className={cn("h-auto w-full", className)}>
      <path
        d="M36 236C16 120 128 40 262 48C408 28 540 108 528 232C536 350 420 408 284 398C140 410 46 356 36 236Z"
        fill="var(--sidebar-accent)"
      />
      <g fill="none" stroke="var(--sky)" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round">
        <path d="M66 214q14 -12 28 0t28 0" />
        <path d="M438 330q14 -12 28 0t28 0" />
        <path d="M196 368q14 -12 28 0t28 0" />
      </g>
      <Bubble x={132} y={118} radius={38} color="var(--sun)" icon={CalendarDays} />
      <Bubble x={246} y={66} radius={32} color="var(--mint)" icon={PenTool} className="[animation-delay:-1s]" />
      <Bubble x={362} y={64} radius={36} color="var(--sky)" icon={Video} className="[animation-delay:-2s]" />
      <Bubble x={474} y={126} radius={34} color="var(--pink)" icon={MessageCircle} className="[animation-delay:-3s]" />
      <Bubble x={506} y={226} radius={28} color="var(--sun)" icon={Wallet} className="[animation-delay:-1.5s]" />
      <Bubble
        x={404}
        y={366}
        radius={32}
        color="var(--mint)"
        icon={BookOpenCheck}
        className="[animation-delay:-2.5s]"
      />
      <Fish x={330} y={222} size={2.3} mood="studious" tilt={-4} className="animate-bob" />
      <Fish x={122} y={250} size={0.62} color="mint" className="animate-bob [animation-delay:-1s]" />
      <Fish x={76} y={304} size={0.5} color="pink" className="animate-bob [animation-delay:-2s]" />
      <Fish x={172} y={318} size={0.68} color="sun" className="animate-bob [animation-delay:-3s]" />
      <Fish
        x={112}
        y={362}
        size={0.46}
        color="coral"
        mood="surprised"
        className="animate-bob [animation-delay:-1.5s]"
      />
    </svg>
  );
}

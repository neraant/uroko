import { cn } from "@workspace/design-system/lib/utils";
import { type PropsWithChildren, type Ref, useLayoutEffect, useRef } from "react";

type ZoomAreaProps = PropsWithChildren<{
  label: string;
  zoom: number;
  startsAt: "top" | "middle";
  contentRef?: Ref<HTMLDivElement>;
  className?: string;
}>;

export function ZoomArea({ label, zoom, startsAt, contentRef, className, children }: ZoomAreaProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef({ x: 0.5, y: startsAt === "top" ? 0 : 0.5 });

  function rememberCenter({ scrollLeft, scrollTop, clientWidth, clientHeight, scrollWidth, scrollHeight }: Element) {
    centerRef.current = {
      x: (scrollLeft + clientWidth / 2) / scrollWidth,
      y: (scrollTop + clientHeight / 2) / scrollHeight,
    };
  }

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (area) {
      const { x, y } = centerRef.current;
      area.scrollTo(x * area.scrollWidth - area.clientWidth / 2, y * area.scrollHeight - area.clientHeight / 2);
    }
  }, [zoom]);

  return (
    <div
      ref={areaRef}
      role="region"
      aria-label={label}
      tabIndex={0}
      onScroll={(event) => rememberCenter(event.currentTarget)}
      className="absolute inset-0 overflow-auto focus-ring outline-none"
    >
      <div ref={contentRef} style={{ "--zoom": zoom }} className={cn("relative w-[calc(100%*var(--zoom))]", className)}>
        {children}
      </div>
    </div>
  );
}

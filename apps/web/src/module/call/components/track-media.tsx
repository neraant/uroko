import { cn } from "@workspace/design-system/lib/utils";
import type { Track } from "livekit-client";
import { type RefObject, useEffect, useRef } from "react";

function useAttachedTrack(ref: RefObject<HTMLMediaElement | null>, track: Track): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    track.attach(element);
    return () => void track.detach(element);
  }, [ref, track]);
}

type TrackVideoProps = { track: Track; label: string; isMirrored?: boolean; isWhole?: boolean };

export function TrackVideo({ track, label, isMirrored = false, isWhole = false }: TrackVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useAttachedTrack(ref, track);

  return (
    <video
      ref={ref}
      aria-label={label}
      autoPlay
      muted
      playsInline
      className={cn("size-full", isWhole ? "object-contain" : "object-cover", isMirrored && "-scale-x-100")}
    />
  );
}

export function TrackSound({ track }: { track: Track }) {
  const ref = useRef<HTMLAudioElement>(null);
  useAttachedTrack(ref, track);

  return <audio ref={ref} autoPlay />;
}

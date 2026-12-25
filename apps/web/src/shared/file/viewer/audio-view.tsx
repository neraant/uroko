import { type SyntheticEvent, useRef } from "react";
import type { ViewProps } from "@/shared/file/viewer/view-props.type";

export function AudioView({ file, onReady, onError }: ViewProps) {
  const isLoadedRef = useRef(false);
  const resumeRef = useRef({ time: 0, speed: 1, isPlaying: false });

  function handleLoaded({ currentTarget: audio }: SyntheticEvent<HTMLAudioElement>) {
    const { time, speed, isPlaying } = resumeRef.current;
    isLoadedRef.current = true;
    audio.currentTime = time;
    audio.playbackRate = speed;
    if (isPlaying) {
      audio.play().catch(() => {});
    }
    onReady();
  }

  // Browsers keep asking the storage link behind the redirect, which expires while the file is open.
  function handleError({ currentTarget: audio }: SyntheticEvent<HTMLAudioElement>) {
    if (!isLoadedRef.current || audio.error?.code !== MediaError.MEDIA_ERR_NETWORK) {
      onError();
      return;
    }
    isLoadedRef.current = false;
    resumeRef.current = { time: audio.currentTime, speed: audio.playbackRate, isPlaying: !audio.paused };
    audio.load();
  }

  return (
    <div className="grid h-full place-items-center p-6">
      <audio
        controls
        preload="metadata"
        src={file.url}
        aria-label={file.name}
        onLoadedMetadata={handleLoaded}
        onError={handleError}
        className="w-full max-w-xl"
      />
    </div>
  );
}

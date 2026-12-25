import { useEffect, useState } from "react";

const MEASURE_INTERVAL_MS = 100;
const SILENCE_DB = -60;
const LOUD_DB = -10;

export function useMicrophoneLevel(track: MediaStreamTrack): number {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    const context = new AudioContext();
    const analyser = new AnalyserNode(context, { fftSize: 1024 });
    context.createMediaStreamSource(new MediaStream([track])).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);

    const interval = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const volume = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
      setLevel(toLevel(20 * Math.log10(volume)));
    }, MEASURE_INTERVAL_MS);

    // Browsers may keep sound processing paused until the first click or key press.
    const controller = new AbortController();
    const resume = () => void context.resume();
    document.addEventListener("pointerdown", resume, { signal: controller.signal });
    document.addEventListener("keydown", resume, { signal: controller.signal });

    return () => {
      controller.abort();
      clearInterval(interval);
      void context.close();
    };
  }, [track]);

  return level;
}

function toLevel(decibels: number): number {
  const level = ((decibels - SILENCE_DB) / (LOUD_DB - SILENCE_DB)) * 100;
  return Math.round(Math.min(Math.max(level, 0), 100));
}

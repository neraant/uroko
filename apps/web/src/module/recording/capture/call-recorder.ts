import { type CallParticipantType } from "@/module/recording/capture/call-participant.type";
import { createCallPicture } from "@/module/recording/capture/call-picture";
import { createCallSound } from "@/module/recording/capture/call-sound";
import { startFrameClock } from "@/module/recording/capture/frame-clock";
import { findRecordingFormat } from "@/module/recording/capture/recording-format";

const FRAMES_PER_SECOND = 15;
const CHUNK_MS = 10_000;
const KEY_FRAME_INTERVAL_MS = 5_000;
const VIDEO_BITS_PER_SECOND = 600_000;
const AUDIO_BITS_PER_SECOND = 64_000;

type RecorderSettingsType = MediaRecorderOptions & { videoKeyFrameIntervalDuration: number };

export type RecordedChunkType = { number: number; blob: Blob; durationMs: number };

type CallRecorderOptionsType = {
  participants: CallParticipantType[];
  onChunk: (chunk: RecordedChunkType) => void;
  onUnexpectedStop: (error: unknown) => void;
};

type CallRecorderType = {
  contentType: string;
  update: (participants: CallParticipantType[]) => void;
  stopAndFlush: () => Promise<{ lastChunkNumber: number }>;
};

export async function startCallRecorder(options: CallRecorderOptionsType): Promise<CallRecorderType> {
  const format = findRecordingFormat();
  if (!format) throw new Error("The browser cannot record video");

  const sound = await createCallSound();
  const cleanups: (() => void)[] = [() => void sound.close()];
  const release = () => cleanups.splice(0).forEach((cleanup) => cleanup());

  try {
    const picture = createCallPicture();
    cleanups.push(picture.close);
    const stream = new MediaStream([...picture.canvas.captureStream(FRAMES_PER_SECOND).getVideoTracks(), sound.track]);
    cleanups.push(() => stream.getTracks().forEach((track) => track.stop()));

    const update = (participants: CallParticipantType[]) => {
      picture.update(participants);
      sound.update(participants);
    };
    update(options.participants);
    picture.draw();
    cleanups.push(startFrameClock(FRAMES_PER_SECOND, picture.draw));

    return startMediaRecorder({ stream, format, update, release, ...options });
  } catch (error) {
    release();
    throw error;
  }
}

type MediaRecorderOptionsType = Pick<CallRecorderOptionsType, "onChunk" | "onUnexpectedStop"> & {
  stream: MediaStream;
  format: string;
  update: CallRecorderType["update"];
  release: () => void;
};

function startMediaRecorder(options: MediaRecorderOptionsType): CallRecorderType {
  const settings: RecorderSettingsType = {
    mimeType: options.format,
    videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
    videoKeyFrameIntervalDuration: KEY_FRAME_INTERVAL_MS,
  };
  const recorder = new MediaRecorder(options.stream, settings);

  let lastChunkNumber = 0;
  let chunkStartedAt = performance.now();
  let isStopRequested = false;
  let failure: Error | undefined;

  recorder.ondataavailable = ({ data }) => {
    if (data.size === 0) return;
    const now = performance.now();
    lastChunkNumber += 1;
    options.onChunk({ number: lastChunkNumber, blob: data, durationMs: Math.round(now - chunkStartedAt) });
    chunkStartedAt = now;
  };

  recorder.onerror = (event) => {
    failure = new Error("The browser failed to record", { cause: "error" in event ? event.error : undefined });
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => {
      options.release();
      resolve();
      if (!isStopRequested) options.onUnexpectedStop(failure ?? new Error("The browser stopped the recording"));
    };
  });

  recorder.start(CHUNK_MS);

  return {
    contentType: recorder.mimeType,
    update: (participants) => {
      if (recorder.state !== "inactive") options.update(participants);
    },
    stopAndFlush: async () => {
      isStopRequested = true;
      if (recorder.state !== "inactive") recorder.stop();
      await stopped;
      if (failure) throw failure;
      return { lastChunkNumber };
    },
  };
}

import { type CallParticipantType } from "@/module/recording/capture/call-participant.type";

const START_TIMEOUT_MS = 5_000;

type CallSoundType = {
  track: MediaStreamTrack;
  update: (participants: CallParticipantType[]) => void;
  close: () => Promise<void>;
};

export async function createCallSound(): Promise<CallSoundType> {
  const context = new AudioContext();
  const mix = context.createMediaStreamDestination();
  const limiter = context.createDynamicsCompressor();
  limiter.connect(mix);
  const sources = new Map<MediaStreamTrack, { node: MediaStreamAudioSourceNode; player: HTMLAudioElement }>();

  const [track] = mix.stream.getAudioTracks();
  if (!track) throw new Error("The browser gave no audio track");

  const keepRunning = () => {
    if (context.state !== "running" && context.state !== "closed") void context.resume();
  };
  const isRunning = await Promise.race([
    context.resume().then(
      () => true,
      () => false,
    ),
    new Promise<false>((resolve) => setTimeout(() => resolve(false), START_TIMEOUT_MS)),
  ]);
  if (!isRunning) {
    await context.close();
    throw new Error("The browser did not start the sound");
  }
  context.addEventListener("statechange", keepRunning);

  function update(participants: CallParticipantType[]) {
    const tracks = participants
      .flatMap(({ microphone, screenAudio }) => [microphone, screenAudio])
      .filter((candidate) => candidate !== null);

    for (const [known, source] of sources) {
      if (tracks.includes(known)) continue;
      source.node.disconnect();
      source.player.srcObject = null;
      sources.delete(known);
    }

    for (const added of tracks) {
      if (sources.has(added)) continue;
      const stream = new MediaStream([added]);
      const node = context.createMediaStreamSource(stream);
      node.connect(limiter);

      // Chrome gives Web Audio silence from a remote track that no media element plays: https://crbug.com/933677
      const player = new Audio();
      player.muted = true;
      player.srcObject = stream;
      sources.set(added, { node, player });
    }
  }

  return {
    track,
    update,
    close: async () => {
      update([]);
      await context.close();
    },
  };
}

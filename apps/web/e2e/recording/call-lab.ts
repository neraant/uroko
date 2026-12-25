import { type CallParticipantType } from "@/module/recording/capture/call-participant.type";
import { startCallRecorder } from "@/module/recording/capture/call-recorder";

type LabOptionsType = { cameras: number; hasScreen: boolean };

async function sendThroughWebRtc(tracks: MediaStreamTrack[]): Promise<MediaStreamTrack[]> {
  const sender = new RTCPeerConnection();
  const receiver = new RTCPeerConnection();
  sender.onicecandidate = ({ candidate }) => void receiver.addIceCandidate(candidate ?? undefined);
  receiver.onicecandidate = ({ candidate }) => void sender.addIceCandidate(candidate ?? undefined);
  for (const track of tracks) sender.addTrack(track);

  await sender.setLocalDescription();
  if (sender.localDescription) await receiver.setRemoteDescription(sender.localDescription);
  await receiver.setLocalDescription();
  if (receiver.localDescription) await sender.setRemoteDescription(receiver.localDescription);
  return receiver.getReceivers().map((entry) => entry.track);
}

function createRedScreen(): MediaStreamTrack {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const context = canvas.getContext("2d");
  const [track] = canvas.captureStream(5).getVideoTracks();
  if (!context || !track) throw new Error("No screen track");

  setInterval(() => {
    context.fillStyle = "rgb(255 0 0)";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }, 200);
  return track;
}

async function startCallLab({ cameras, hasScreen }: LabOptionsType) {
  const local = await navigator.mediaDevices.getUserMedia({
    video: { width: 960, height: 540, frameRate: 15 },
    audio: true,
  });
  const participants = await Promise.all(
    Array.from({ length: cameras }, async (_, index): Promise<CallParticipantType> => {
      const remote = await sendThroughWebRtc(local.getTracks().map((track) => track.clone()));
      return {
        id: String(index),
        name: `Participant ${index + 1}`,
        camera: remote.find((track) => track.kind === "video") ?? null,
        microphone: remote.find((track) => track.kind === "audio") ?? null,
        screen: hasScreen && index === 0 ? createRedScreen() : null,
        screenAudio: null,
      };
    }),
  );

  const chunks: { number: number; size: number; durationMs: number }[] = [];
  const blobs: Blob[] = [];
  const failures: string[] = [];
  const recorder = await startCallRecorder({
    participants,
    onChunk: ({ number, blob, durationMs }) => {
      chunks.push({ number, size: blob.size, durationMs });
      blobs.push(blob);
    },
    onUnexpectedStop: (error) => failures.push(String(error)),
  });

  return {
    chunks,
    failures,
    contentType: recorder.contentType,
    stop: recorder.stopAndFlush,
    stopScreen: () => recorder.update(participants.map((participant) => ({ ...participant, screen: null }))),
    file: () => new Blob(blobs, { type: recorder.contentType }),
  };
}

async function measureVolume(file: Blob): Promise<number> {
  const audio = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(await file.arrayBuffer());
  return audio.getChannelData(0).reduce((loudest, sample) => Math.max(loudest, Math.abs(sample)), 0);
}

async function readFrames(file: Blob, seconds: number[]): Promise<{ screenPixel: number[]; picture: string }[]> {
  const video = document.createElement("video");
  video.muted = true;
  video.src = URL.createObjectURL(file);
  await new Promise((resolve) => (video.onloadeddata = resolve));

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");

  const frames = [];
  for (const second of seconds) {
    await new Promise((resolve) => {
      video.onseeked = resolve;
      video.currentTime = second;
    });
    context.drawImage(video, 0, 0);
    const [red = 0, green = 0, blue = 0] = context.getImageData(300, 360, 1, 1).data;
    frames.push({ screenPixel: [red, green, blue], picture: canvas.toDataURL("image/png") });
  }
  return frames;
}

const lab = { startCallLab, measureVolume, readFrames };

declare global {
  var callLab: typeof lab;
}

globalThis.callLab = lab;

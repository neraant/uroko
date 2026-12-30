import {
  AudioPresets,
  DefaultReconnectPolicy,
  type RoomOptions,
  type ScreenShareCaptureOptions,
  VideoPreset,
  VideoPresets,
} from "livekit-client";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";

const RECONNECT_DELAYS_MS = [0, 500, 1_500, 3_000];
const SCREEN = new VideoPreset(1920, 1080, 1_500_000, 5, "medium");

export const SCREEN_CAPTURE: ScreenShareCaptureOptions = {
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  resolution: SCREEN.resolution,
  contentHint: "detail",
  selfBrowserSurface: "exclude",
  surfaceSwitching: "include",
  systemAudio: "exclude",
};

export const createRoomOptions = ({ camera, microphone, speakerId }: CallDevicesType): RoomOptions => ({
  adaptiveStream: true,
  dynacast: true,
  reconnectPolicy: new DefaultReconnectPolicy(RECONNECT_DELAYS_MS),
  videoCaptureDefaults: { deviceId: camera.deviceId, resolution: VideoPresets.h540.resolution },
  audioCaptureDefaults: { deviceId: microphone.deviceId },
  audioOutput: { deviceId: speakerId },
  publishDefaults: {
    simulcast: true,
    videoEncoding: { ...VideoPresets.h540.encoding, priority: "low" },
    videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
    screenShareEncoding: SCREEN.encoding,
    audioPreset: { ...AudioPresets.music, priority: "high" },
    red: true,
    dtx: true,
  },
});

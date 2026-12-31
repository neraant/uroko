import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import {
  callAttributesSchema,
  type CallAttributesType,
  type CallConnectionType,
} from "@workspace/contract/call/call.schema";
import {
  ConnectionQuality,
  ConnectionState,
  DisconnectReason,
  type LocalParticipant,
  type Participant,
  Room,
  RoomEvent,
  Track,
} from "livekit-client";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import {
  DEVICE_KINDS,
  type DeviceKindType,
  type DeviceProblemType,
  toDeviceProblem,
} from "@/module/call/utils/capture-devices";
import { createRoomOptions, SCREEN_CAPTURE } from "@/module/call/utils/room-options";

export type CallParticipantType = {
  id: string;
  name: string;
  role: CallAttributesType["role"] | undefined;
  isYou: boolean;
  camera: Track | null;
  screen: Track | null;
  sounds: Track[];
  isMicrophoneOn: boolean;
  handRaisedAt: string | null;
  isSpeaking: boolean;
  isConnectionWeak: boolean;
};

type ConnectedStateType = {
  status: "connected";
  isReconnecting: boolean;
  isSoundBlocked: boolean;
  wasMuted: boolean;
  problems: Partial<Record<DeviceKindType, DeviceProblemType>>;
  participants: CallParticipantType[];
};

export type CallStateType =
  | ConnectedStateType
  | { status: "failed"; error: unknown }
  | { status: "connecting" | "rejoining" | "joinedElsewhere" | "endedByServer" };

type JoinType = (signal: AbortSignal) => Promise<CallConnectionType>;

const REJOIN_DELAYS_MS = [1_000, 2_000, 5_000];
const MAX_REJOIN_DELAY_MS = 10_000;

const REFUSALS: unknown[] = [CallErrorCode.NotFound, CallErrorCode.NotOpen];

const END_BY_REASON: Partial<Record<DisconnectReason, "joinedElsewhere" | "endedByServer">> = {
  [DisconnectReason.DUPLICATE_IDENTITY]: "joinedElsewhere",
  [DisconnectReason.PARTICIPANT_REMOVED]: "endedByServer",
  [DisconnectReason.ROOM_DELETED]: "endedByServer",
};

const VISIBLE_EVENTS = [
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.ParticipantAttributesChanged,
  RoomEvent.TrackPublished,
  RoomEvent.TrackUnpublished,
  RoomEvent.TrackSubscribed,
  RoomEvent.TrackUnsubscribed,
  RoomEvent.TrackMuted,
  RoomEvent.TrackUnmuted,
  RoomEvent.TrackStreamStateChanged,
  RoomEvent.LocalTrackPublished,
  RoomEvent.LocalTrackUnpublished,
  RoomEvent.ActiveSpeakersChanged,
  RoomEvent.ConnectionQualityChanged,
  RoomEvent.ConnectionStateChanged,
  RoomEvent.AudioPlaybackStatusChanged,
] as const;

export class CallConnection {
  private state: CallStateType = { status: "connecting" };
  private readonly listeners = new Set<() => void>();
  private readonly devices: CallDevicesType;
  private room: Room | null = null;
  private problems: ConnectedStateType["problems"] = {};
  private wasMuted = false;
  private visit = new AbortController();

  constructor(
    devices: CallDevicesType,
    private readonly join: JoinType,
  ) {
    this.devices = { ...devices, camera: { ...devices.camera }, microphone: { ...devices.microphone } };
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getState = (): CallStateType => this.state;

  open(): void {
    this.close();
    this.visit = new AbortController();
    this.setState({ status: "connecting" });
    void this.stayInCall(this.visit.signal);
  }

  close(): void {
    this.visit.abort();
    void this.room?.disconnect();
    this.room = null;
  }

  async turn(kind: DeviceKindType, isOn: boolean): Promise<void> {
    const { room } = this;
    this.devices[kind].isOn = isOn;
    if (!room) {
      return;
    }
    try {
      await setDevice(room.localParticipant, kind, isOn);
      this.problems = { ...this.problems, [kind]: undefined };
      if (kind === "microphone") {
        this.wasMuted = false;
      }
    } catch (error) {
      if (room !== this.room) {
        return;
      }
      this.devices[kind].isOn = false;
      this.problems = { ...this.problems, [kind]: toDeviceProblem(error) };
    }
    this.show();
  }

  async shareScreen(isOn: boolean): Promise<void> {
    try {
      await this.room?.localParticipant.setScreenShareEnabled(isOn, SCREEN_CAPTURE);
    } catch (error) {
      if (!isCancelled(error)) {
        throw error;
      }
    }
  }

  async allowSound(): Promise<void> {
    await this.room?.startAudio();
  }

  private async stayInCall(signal: AbortSignal): Promise<void> {
    let hasJoined = false;
    let failures = 0;

    while (!signal.aborted) {
      try {
        const room = await this.enter(signal);
        hasJoined = true;
        failures = 0;
        const reason = await room.ended;
        this.room = null;
        const end = reason && END_BY_REASON[reason];
        if (end && !signal.aborted) {
          this.setState({ status: end });
          return;
        }
      } catch (error) {
        if (signal.aborted) {
          return;
        }
        if (!hasJoined) {
          this.setState({ status: "failed", error });
          return;
        }
        if (isRefused(error)) {
          this.setState({ status: "endedByServer" });
          return;
        }
      }
      if (!signal.aborted) {
        this.setState({ status: "rejoining" });
        await waitForNetwork(REJOIN_DELAYS_MS[failures++] ?? MAX_REJOIN_DELAY_MS, signal);
      }
    }
  }

  private async enter(signal: AbortSignal): Promise<{ ended: Promise<DisconnectReason | undefined> }> {
    const { serverUrl, token } = await this.join(signal);
    signal.throwIfAborted();

    const room = new Room(createRoomOptions(this.devices));
    this.room = room;
    const ended = new Promise<DisconnectReason | undefined>((resolve) => room.on(RoomEvent.Disconnected, resolve));
    await room.connect(serverUrl, token).catch(() => {
      throw new CallConnectionError();
    });
    signal.throwIfAborted();

    room.on(RoomEvent.TrackMuted, ({ source }, { isLocal }) => {
      if (isLocal && source === Track.Source.Microphone && this.devices.microphone.isOn) {
        this.devices.microphone.isOn = false;
        this.wasMuted = true;
      }
    });
    VISIBLE_EVENTS.forEach((event) => room.on(event, () => this.show()));
    this.show();
    for (const kind of DEVICE_KINDS) {
      if (this.devices[kind].isOn) {
        void this.turn(kind, true);
      }
    }
    return { ended };
  }

  private show(): void {
    const { room, problems, wasMuted } = this;
    if (!room || room.state === ConnectionState.Disconnected) {
      return;
    }
    this.setState({
      status: "connected",
      isReconnecting: room.state !== ConnectionState.Connected,
      isSoundBlocked: !room.canPlaybackAudio,
      wasMuted,
      problems,
      participants: [room.localParticipant, ...room.remoteParticipants.values()].map(toCallParticipant),
    });
  }

  private setState(state: CallStateType): void {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}

class CallConnectionError extends Error {
  readonly code = CallErrorCode.VideoUnavailable;
}

function toCallParticipant(participant: Participant): CallParticipantType {
  const { identity, name, attributes, isLocal, connectionQuality } = participant;
  const findTrack = (source: Track.Source): Track | null => {
    const publication = participant.getTrackPublication(source);
    return publication && !publication.isMuted ? (publication.track ?? null) : null;
  };
  const camera = findTrack(Track.Source.Camera);
  const callAttributes = callAttributesSchema.safeParse(attributes).data;
  const sounds = [findTrack(Track.Source.Microphone), findTrack(Track.Source.ScreenShareAudio)];

  return {
    id: identity,
    name: name ?? "",
    role: callAttributes?.role,
    isYou: isLocal,
    camera,
    screen: findTrack(Track.Source.ScreenShare),
    sounds: isLocal ? [] : sounds.filter((sound) => sound !== null),
    isMicrophoneOn: participant.isMicrophoneEnabled,
    handRaisedAt: callAttributes?.handRaisedAt ?? null,
    isSpeaking: participant.isSpeaking,
    isConnectionWeak:
      connectionQuality === ConnectionQuality.Poor ||
      connectionQuality === ConnectionQuality.Lost ||
      camera?.streamState === Track.StreamState.Paused,
  };
}

async function setDevice(participant: LocalParticipant, kind: DeviceKindType, isOn: boolean): Promise<void> {
  if (kind === "camera") {
    await participant.setCameraEnabled(isOn);
  } else {
    await participant.setMicrophoneEnabled(isOn);
  }
}

const isCancelled = (error: unknown): boolean => error instanceof DOMException && error.name === "NotAllowedError";

type FailureType = { code?: unknown; status?: unknown; data?: { code?: unknown } | null };

export function isVideoUnavailable(error: unknown): boolean {
  const { code, data } = (error ?? {}) as FailureType;
  return (data?.code ?? code) === CallErrorCode.VideoUnavailable;
}

function isRefused(error: unknown): boolean {
  const { status, data } = (error ?? {}) as FailureType;
  return status === 401 || REFUSALS.includes(data?.code);
}

function waitForNetwork(delayMs: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      window.removeEventListener("online", finish);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, delayMs);
    window.addEventListener("online", finish);
    signal.addEventListener("abort", finish);
  });
}

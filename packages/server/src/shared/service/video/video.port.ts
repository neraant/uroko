export type VideoTrackSourceType = "camera" | "microphone" | "screen";

export type VideoParticipantType = { identity: string; joinedAt: Date };

export type VideoEventType =
  | { type: "roomFinished"; room: string }
  | { type: "participantJoined" | "participantLeft"; room: string; identity: string };

// LiveKit may lose, repeat or delay an event: ask `listParticipants` who is in the room now.
export type VideoEventHandlerType = (event: VideoEventType) => Promise<void>;

export class VideoUnavailableError extends Error {
  constructor(cause: unknown) {
    super("The video service is unavailable", { cause });
    this.name = "VideoUnavailableError";
  }
}

export type VideoPortType = {
  serverUrl: string;
  ensureRoom: (room: { name: string; maxParticipants: number; emptyTimeoutSeconds: number }) => Promise<void>;
  closeRoom: (room: string) => Promise<void>;
  signToken: (participant: {
    room: string;
    identity: string;
    name: string;
    attributes?: Record<string, string>;
    expiresInSeconds: number;
  }) => Promise<string>;
  listRooms: () => Promise<string[]>;
  listParticipants: (room: string) => Promise<VideoParticipantType[]>;
  mute: (participant: { room: string; identity: string; source: VideoTrackSourceType }) => Promise<void>;
  setAttributes: (participant: { room: string; identity: string; attributes: Record<string, string> }) => Promise<void>;
  removeParticipant: (participant: { room: string; identity: string }) => Promise<void>;
  startEvents: (handler: VideoEventHandlerType) => { stop: () => void };
  handleWebhook: (request: Request) => Promise<Response>;
};

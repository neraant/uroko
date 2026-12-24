export type VideoTrackSourceType = "camera" | "microphone" | "screen";

export type VideoParticipantType = { identity: string; joinedAt: Date };

export type VideoEventType =
  | { type: "roomFinished"; room: string }
  | { type: "participantJoined" | "participantLeft"; room: string; identity: string }
  | { type: "ignored" };

export type VideoPortType = {
  serverUrl: string;
  ensureRoom: (room: { name: string; maxParticipants: number; emptyTimeoutSeconds: number }) => Promise<void>;
  closeRoom: (room: string) => Promise<void>;
  createToken: (participant: {
    room: string;
    identity: string;
    name: string;
    expiresInSeconds: number;
  }) => Promise<string>;
  listRooms: () => Promise<string[]>;
  listParticipants: (room: string) => Promise<VideoParticipantType[]>;
  mute: (participant: { room: string; identity: string; source: VideoTrackSourceType }) => Promise<void>;
  setAttributes: (participant: { room: string; identity: string; attributes: Record<string, string> }) => Promise<void>;
  removeParticipant: (participant: { room: string; identity: string }) => Promise<void>;
  readWebhook: (request: { body: string; authorization: string }) => Promise<VideoEventType>;
};

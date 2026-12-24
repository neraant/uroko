export type VideoTrackSourceType = "camera" | "microphone" | "screen";

export type VideoParticipantType = { identity: string; joinedAt: Date };

export type VideoEventType =
  | { type: "roomFinished"; room: string }
  | { type: "participantJoined" | "participantLeft"; room: string; identity: string };

export type VideoPortType = {
  /** The browser connects here with a token. */
  serverUrl: string;
  /** An existing room with this name is kept as it is. */
  createRoom: (room: { name: string; maxParticipants: number; emptyTimeoutSeconds: number }) => Promise<void>;
  /** Disconnects everyone. A missing room is not an error. */
  closeRoom: (room: string) => Promise<void>;
  createToken: (participant: {
    room: string;
    identity: string;
    name: string;
    expiresInSeconds: number;
  }) => Promise<string>;
  /** A missing room has no participants. */
  listParticipants: (room: string) => Promise<VideoParticipantType[]>;
  /** The participant can unmute themselves. Someone who is not in the room is not an error. */
  mute: (participant: { room: string; identity: string; source: VideoTrackSourceType }) => Promise<void>;
  /** An unexpired token still lets the person back in. Someone who is not in the room is not an error. */
  removeParticipant: (participant: { room: string; identity: string }) => Promise<void>;
  /** Throws if the signature is wrong. Returns null for events Uroko does not use. */
  readWebhook: (request: { body: string; authorization: string }) => Promise<VideoEventType | null>;
};

import { AccessToken, RoomServiceClient, TrackSource, TwirpError, WebhookReceiver } from "livekit-server-sdk";
import type { VideoPortType, VideoTrackSourceType } from "#src/shared/service/video/video.port";

type LiveKitConfigType = { url: string; apiKey: string; apiSecret: string };

const TRACK_SOURCES: Record<VideoTrackSourceType, TrackSource[]> = {
  camera: [TrackSource.CAMERA],
  microphone: [TrackSource.MICROPHONE],
  screen: [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO],
};

async function orIfMissing<T>(request: Promise<T>, fallback: T): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof TwirpError && error.code === "not_found") {
      return fallback;
    }
    throw error;
  }
}

export function createLiveKitVideo({ url, apiKey, apiSecret }: LiveKitConfigType): VideoPortType {
  const rooms = new RoomServiceClient(url.replace(/^ws/, "http"), apiKey, apiSecret);
  const webhooks = new WebhookReceiver(apiKey, apiSecret);

  return {
    serverUrl: url,

    ensureRoom: async ({ name, maxParticipants, emptyTimeoutSeconds }) => {
      await rooms.createRoom({
        name,
        maxParticipants,
        emptyTimeout: emptyTimeoutSeconds,
        departureTimeout: emptyTimeoutSeconds,
      });
    },

    closeRoom: (room) => orIfMissing(rooms.deleteRoom(room), undefined),

    createToken: ({ room, identity, name, expiresInSeconds }) => {
      if (expiresInSeconds <= 0) {
        throw new RangeError("A token must live longer than 0 seconds");
      }
      const token = new AccessToken(apiKey, apiSecret, { identity, name, ttl: expiresInSeconds });
      token.addGrant({ roomJoin: true, room });
      return token.toJwt();
    },

    listRooms: async () => (await rooms.listRooms()).map(({ name }) => name),

    listParticipants: async (room) => {
      const participants = await orIfMissing(rooms.listParticipants(room), []);
      return participants.map(({ identity, joinedAt }) => ({ identity, joinedAt: new Date(Number(joinedAt) * 1000) }));
    },

    mute: async ({ room, identity, source }) => {
      const participant = await orIfMissing(rooms.getParticipant(room, identity), null);
      const tracks = participant?.tracks.filter((track) => TRACK_SOURCES[source].includes(track.source)) ?? [];
      await Promise.all(
        tracks.map((track) => orIfMissing(rooms.mutePublishedTrack(room, identity, track.sid, true), null)),
      );
    },

    setAttributes: async ({ room, identity, attributes }) => {
      await orIfMissing(rooms.updateParticipant(room, identity, { attributes }), null);
    },

    removeParticipant: ({ room, identity }) => {
      const revokeTokenTs = BigInt(Math.floor(Date.now() / 1000));
      return orIfMissing(rooms.removeParticipant(room, identity, { revokeTokenTs }), undefined);
    },

    readWebhook: async ({ body, authorization }) => {
      const { event, room, participant } = await webhooks.receive(body, authorization);
      if (!room) {
        return { type: "ignored" };
      }
      if (event === "room_finished") {
        return { type: "roomFinished", room: room.name };
      }
      if (!participant) {
        return { type: "ignored" };
      }
      if (event === "participant_joined") {
        return { type: "participantJoined", room: room.name, identity: participant.identity };
      }
      if (event === "participant_left" || event === "participant_connection_aborted") {
        return { type: "participantLeft", room: room.name, identity: participant.identity };
      }
      return { type: "ignored" };
    },
  };
}

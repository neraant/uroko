import {
  AccessToken,
  RoomServiceClient,
  ServerError,
  TrackSource,
  type WebhookEvent,
  WebhookReceiver,
} from "livekit-server-sdk";
import type { LoggerType } from "#src/shared/log/app.logger";
import {
  type VideoEventHandlerType,
  type VideoEventType,
  type VideoPortType,
  type VideoTrackSourceType,
  VideoUnavailableError,
} from "#src/shared/service/video/video.port";

type LiveKitConfigType = { url: string; apiKey: string; apiSecret: string; logger: LoggerType };

// LiveKit Cloud forgets a revoked token after 10 minutes.
const MAX_TOKEN_LIFETIME_SECONDS = 600;

const TRACK_SOURCES: Record<VideoTrackSourceType, TrackSource[]> = {
  camera: [TrackSource.CAMERA],
  microphone: [TrackSource.MICROPHONE],
  screen: [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO],
};

async function send<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw new VideoUnavailableError(error);
  }
}

function sendOrIfMissing<T>(request: Promise<T>, fallback: T): Promise<T> {
  return send(
    request.catch((error: unknown) => {
      if (error instanceof ServerError && error.code === "not_found") {
        return fallback;
      }
      throw error;
    }),
  );
}

function toVideoEvent({ event, room, participant }: WebhookEvent): VideoEventType | null {
  if (!room) {
    return null;
  }
  if (event === "room_finished") {
    return { type: "roomFinished", room: room.name };
  }
  if (!participant) {
    return null;
  }
  if (event === "participant_joined") {
    return { type: "participantJoined", room: room.name, identity: participant.identity };
  }
  if (event === "participant_left" || event === "participant_connection_aborted") {
    return { type: "participantLeft", room: room.name, identity: participant.identity };
  }
  return null;
}

export function createLiveKitVideo({ url, apiKey, apiSecret, logger }: LiveKitConfigType): VideoPortType {
  const rooms = new RoomServiceClient(url.replace(/^ws/, "http"), apiKey, apiSecret);
  const webhooks = new WebhookReceiver(apiKey, apiSecret);
  let handler: VideoEventHandlerType | undefined;

  return {
    serverUrl: url,

    ensureRoom: async ({ name, maxParticipants, emptyTimeoutSeconds }) => {
      await send(
        rooms.createRoom({
          name,
          maxParticipants,
          emptyTimeout: emptyTimeoutSeconds,
          departureTimeout: emptyTimeoutSeconds,
        }),
      );
    },

    closeRoom: (room) => sendOrIfMissing(rooms.deleteRoom(room), undefined),

    signToken: ({ room, identity, name, attributes, expiresInSeconds }) => {
      if (expiresInSeconds <= 0 || expiresInSeconds > MAX_TOKEN_LIFETIME_SECONDS) {
        throw new RangeError(`A token must live from 1 to ${MAX_TOKEN_LIFETIME_SECONDS} seconds`);
      }
      const token = new AccessToken(apiKey, apiSecret, { identity, name, attributes, ttl: expiresInSeconds });
      token.addGrant({ roomJoin: true, room });
      return token.toJwt();
    },

    listRooms: async () => (await send(rooms.listRooms())).map(({ name }) => name),

    listParticipants: async (room) => {
      const participants = await sendOrIfMissing(rooms.listParticipants(room), []);
      return participants.map(({ identity, joinedAt }) => ({ identity, joinedAt: new Date(Number(joinedAt) * 1000) }));
    },

    mute: async ({ room, identity, source }) => {
      const findTracks = async () => {
        const participant = await sendOrIfMissing(rooms.getParticipant(room, identity), null);
        return participant?.tracks.filter((track) => TRACK_SOURCES[source].includes(track.source)) ?? [];
      };
      const muteTrack = async (sid: string) => {
        try {
          await send(rooms.mutePublishedTrack(room, identity, sid, true));
        } catch (error) {
          // LiveKit answers "unavailable", not "not found", when the participant has just left.
          if ((await findTracks()).some((track) => track.sid === sid)) {
            throw error;
          }
        }
      };
      await Promise.all((await findTracks()).map(({ sid }) => muteTrack(sid)));
    },

    setAttributes: async ({ room, identity, attributes }) => {
      await sendOrIfMissing(rooms.updateParticipant(room, identity, { attributes }), null);
    },

    removeParticipant: ({ room, identity }) => {
      // Tokens issued before this second are refused. The next second covers a token issued just now.
      const revokeTokenTs = BigInt(Math.floor(Date.now() / 1000) + 1);
      return sendOrIfMissing(rooms.removeParticipant(room, identity, { revokeTokenTs }), undefined);
    },

    startEvents: (newHandler) => {
      handler = newHandler;
      return { stop: () => (handler = undefined) };
    },

    handleWebhook: async (request) => {
      const body = await request.text();
      let event: VideoEventType | null;
      try {
        event = toVideoEvent(await webhooks.receive(body, request.headers.get("authorization") ?? ""));
      } catch (err) {
        logger.warn({ err }, "LiveKit webhook refused");
        return new Response(null, { status: 401 });
      }

      try {
        if (event) {
          await handler?.(event);
        }
        return new Response(null, { status: 200 });
      } catch (err) {
        logger.error({ err, event: event?.type }, "LiveKit webhook failed");
        return new Response(null, { status: 500 });
      }
    },
  };
}

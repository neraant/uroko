import type { LoggerType } from "#src/shared/log/app.logger";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";
import type { VideoEventHandlerType, VideoPortType } from "#src/shared/service/video/video.port";

// `livekit-server --dev` always uses these keys.
const LOCAL_LIVEKIT = { url: "ws://localhost:7880", apiKey: "devkey", apiSecret: "secret" };
const POLL_INTERVAL_MS = 2_000;

type ParticipantsType = Map<string, number>;

declare global {
  var __stopDevVideoEvents: (() => void) | undefined;
}

export function createDevVideo(logger: LoggerType): VideoPortType {
  const video = createLiveKitVideo({ ...LOCAL_LIVEKIT, logger });

  return {
    ...video,

    startEvents: (handler) => {
      // Next.js reloads this module in development, and the old timer would keep running.
      globalThis.__stopDevVideoEvents?.();
      const webhooks = video.startEvents(handler);
      const stopPolling = pollRooms(video, handler, logger);
      const stop = () => {
        stopPolling();
        webhooks.stop();
      };
      globalThis.__stopDevVideoEvents = stop;
      return { stop };
    },
  };
}

function pollRooms(video: VideoPortType, handler: VideoEventHandlerType, logger: LoggerType): () => void {
  const reported = new Map<string, ParticipantsType>();
  let isBusy = false;
  let isUnavailable = false;

  async function poll(): Promise<void> {
    try {
      const rooms = await video.listRooms();
      isUnavailable = false;
      for (const room of new Set([...reported.keys(), ...rooms])) {
        await reportRoom(room, rooms.includes(room)).catch((err: unknown) =>
          logger.error({ err, room }, "video event failed"),
        );
      }
    } catch (err) {
      if (!isUnavailable) {
        logger.warn({ err }, "local LiveKit is unavailable");
      }
      isUnavailable = true;
    }
  }

  async function reportRoom(room: string, isOpen: boolean): Promise<void> {
    const known = reported.get(room) ?? new Map<string, number>();
    reported.set(room, known);
    const participants = await video.listParticipants(room);
    const current = new Map(participants.map(({ identity, joinedAt }) => [identity, joinedAt.getTime()]));

    for (const identity of [...known.keys()].filter((identity) => !current.has(identity))) {
      await handler({ type: "participantLeft", room, identity });
      known.delete(identity);
    }
    for (const [identity, joinedAt] of current) {
      if (known.get(identity) !== joinedAt) {
        await handler({ type: "participantJoined", room, identity });
        known.set(identity, joinedAt);
      }
    }
    if (!isOpen) {
      await handler({ type: "roomFinished", room });
      reported.delete(room);
    }
  }

  const interval = setInterval(() => {
    if (!isBusy) {
      isBusy = true;
      void poll().finally(() => (isBusy = false));
    }
  }, POLL_INTERVAL_MS).unref();
  return () => clearInterval(interval);
}

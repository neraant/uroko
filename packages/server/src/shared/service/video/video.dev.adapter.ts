import type { LoggerType } from "#src/shared/log/app.logger";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";
import type { VideoEventHandlerType, VideoPortType } from "#src/shared/service/video/video.port";

// `livekit-server --dev` always uses these keys.
const LOCAL_LIVEKIT = { url: "ws://localhost:7880", apiKey: "devkey", apiSecret: "secret" };
const POLL_INTERVAL_MS = 2_000;

type ParticipantsType = Map<string, number>;

export function createDevVideo(logger: LoggerType): VideoPortType {
  const video = createLiveKitVideo({ ...LOCAL_LIVEKIT, logger });

  return {
    ...video,

    startEvents: (handler) => {
      const webhooks = video.startEvents(handler);
      const reported = new Map<string, ParticipantsType>();
      let isBusy = false;
      let isFailing = false;

      async function poll(): Promise<void> {
        if (isBusy) {
          return;
        }
        isBusy = true;
        try {
          await reportChanges(video, reported, handler);
          isFailing = false;
        } catch (err) {
          if (!isFailing) {
            logger.warn({ err }, "local LiveKit poll failed");
          }
          isFailing = true;
        } finally {
          isBusy = false;
        }
      }

      const interval = setInterval(() => void poll(), POLL_INTERVAL_MS).unref();
      return {
        stop: () => {
          clearInterval(interval);
          webhooks.stop();
        },
      };
    },
  };
}

async function reportChanges(
  video: VideoPortType,
  reported: Map<string, ParticipantsType>,
  handler: VideoEventHandlerType,
): Promise<void> {
  const rooms = await video.listRooms();

  for (const room of new Set([...reported.keys(), ...rooms])) {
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
    if (!rooms.includes(room)) {
      await handler({ type: "roomFinished", room });
      reported.delete(room);
    }
  }
}

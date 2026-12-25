import {
  channelListSchema,
  REALTIME_CHANNEL_PARAM,
  REALTIME_WORKSPACE_PARAM,
} from "@workspace/contract/shared/realtime.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { toOrpcError } from "#src/shared/orpc/orpc.error";
import type { OpenScopeType } from "#src/shared/orpc/scope";
import { createChannelFilter, type ModuleChannelsType } from "#src/shared/realtime/channel.access";
import { createRealtimeStream } from "#src/shared/realtime/realtime.stream";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

type RealtimeHandlerDepsType = {
  realtime: RealtimePortType;
  openScope: OpenScopeType;
  logger: LoggerType;
  modules: ModuleChannelsType[];
};

export function createRealtimeHandler({ realtime, openScope, logger, modules }: RealtimeHandlerDepsType) {
  const filterChannels = createChannelFilter(modules);

  return async (request: Request): Promise<Response> => {
    const { searchParams } = new URL(request.url);
    const channels = channelListSchema.safeParse(searchParams.getAll(REALTIME_CHANNEL_PARAM));
    if (!channels.success) {
      return Response.json({ code: "BAD_REQUEST" }, { status: 400 });
    }

    const reopenScope = () =>
      openScope({
        headers: request.headers,
        workspaceId: searchParams.get(REALTIME_WORKSPACE_PARAM),
        readCall: () => Promise.resolve({ procedure: "realtime.connect", access: "read", targetId: null }),
      });

    try {
      const scope = await reopenScope();
      const stream = createRealtimeStream({
        realtime,
        logger,
        filterChannels,
        scope,
        reopenScope,
        channels: channels.data,
        signal: request.signal,
      });
      // `no-transform` stops Next.js from compressing the stream, which would hold events back.
      return new Response(stream, {
        headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" },
      });
    } catch (err) {
      const { status, code } = toOrpcError(err);
      if (status >= 500) {
        logger.error({ err }, "realtime connection failed");
      }
      return Response.json({ code }, { status });
    }
  };
}

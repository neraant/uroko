import {
  ChannelKind,
  channelListSchema,
  REALTIME_CHANNEL_PARAM,
  REALTIME_WORKSPACE_PARAM,
} from "@workspace/contract/shared/realtime.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { toOrpcError } from "#src/shared/orpc/orpc.error";
import type { CallType, OpenScopeType } from "#src/shared/orpc/scope";
import { createChannelFilter, type ModuleChannelsType } from "#src/shared/realtime/channel.access";
import { createConnectionLimit } from "#src/shared/realtime/connection.limit";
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
  const takeConnection = createConnectionLimit();

  return async (request: Request): Promise<Response> => {
    const { searchParams } = new URL(request.url);
    const channels = channelListSchema.safeParse(searchParams.getAll(REALTIME_CHANNEL_PARAM));
    if (!channels.success) {
      return Response.json({ code: "BAD_REQUEST" }, { status: 400 });
    }

    const target = { headers: request.headers, workspaceId: searchParams.get(REALTIME_WORKSPACE_PARAM) };
    const readCall = (): Promise<CallType> =>
      Promise.resolve({
        procedure: "realtime.connect",
        access: "read",
        targetId: channels.data.filter((channel) => !channel.startsWith(`${ChannelKind.User}:`)).join(" ") || null,
      });

    try {
      const { actor, workspace } = await openScope({ ...target, readCall });
      const releaseConnection = takeConnection(actor.userId);
      if (!releaseConnection) {
        return Response.json({ code: "TOO_MANY_REQUESTS" }, { status: 429 });
      }
      const stream = createRealtimeStream({
        realtime,
        logger,
        filterChannels,
        userIds: [...new Set([actor.userId, workspace.userId])],
        reopenScope: () => openScope({ ...target, readCall: null }),
        onStop: releaseConnection,
        channels: channels.data,
        signal: request.signal,
      });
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

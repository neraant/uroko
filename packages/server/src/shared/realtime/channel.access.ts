import { ChannelKind, type ChannelKindType, type ChannelType } from "@workspace/contract/shared/realtime.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

type CanListenType = (scope: ScopeType, id: string) => Promise<boolean>;

export type ModuleChannelsType = { channels?: Partial<Record<ChannelKindType, CanListenType>> };

export type FilterChannelsType = (scope: ScopeType, channels: ChannelType[]) => Promise<ChannelType[]>;

const userChannels: ModuleChannelsType = {
  channels: { [ChannelKind.User]: (scope, id) => Promise.resolve(id === scope.workspace.userId) },
};

export function createChannelFilter(modules: ModuleChannelsType[]): FilterChannelsType {
  const rules = new Map<string, CanListenType>();
  for (const { channels = {} } of [userChannels, ...modules]) {
    for (const [kind, canListen] of Object.entries(channels)) {
      if (rules.has(kind)) {
        throw new Error(`The channel kind "${kind}" is already taken`);
      }
      rules.set(kind, canListen);
    }
  }

  return async (scope, channels) => {
    const answers = await Promise.all(
      channels.map(async (channel) => {
        const [kind = "", id = ""] = channel.split(":");
        return (await rules.get(kind)?.(scope, id)) ?? false;
      }),
    );
    return channels.filter((_, index) => answers[index]);
  };
}

export const toAccessChannel = (userId: string): string => `access:${userId}`;

export function announceAccessChange(realtime: Pick<RealtimePortType, "publish">, userId: string): Promise<void> {
  return realtime.publish(toAccessChannel(userId), { type: "access.changed" });
}

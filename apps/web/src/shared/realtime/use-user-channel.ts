import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/orpc/orpc.client";
import { type ChannelHandlersType, useChannel } from "@/shared/realtime/use-channel";

export function useUserChannel(handlers: ChannelHandlersType): void {
  const { data: scope } = useQuery(orpc.auth.me.queryOptions());
  useChannel(scope && `user:${scope.workspace.userId}`, handlers);
}

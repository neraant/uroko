import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { ActorType } from "@workspace/contract/auth/auth.schema";
import type { PropsWithChildren } from "react";
import { orpc } from "@/shared/orpc/orpc.client";

type ScopeHydrationProps = PropsWithChildren<{ actor: ActorType }>;

export function ScopeHydration({ actor, children }: ScopeHydrationProps) {
  const { userId, name, role } = actor;
  const queryClient = new QueryClient();
  queryClient.setQueryData(orpc.auth.me.queryKey(), { actor, workspace: { userId, name, role } });

  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}

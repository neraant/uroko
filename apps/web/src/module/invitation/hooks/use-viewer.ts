import { ORPCError } from "@orpc/client";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ActorType } from "@workspace/contract/auth/auth.schema";
import { orpc } from "@/shared/orpc/orpc.client";

export function useViewer(): ActorType | null {
  const { data } = useSuspenseQuery({ queryKey: [...orpc.auth.me.key(), "viewer"], queryFn: findViewer });
  return data;
}

async function findViewer(): Promise<ActorType | null> {
  try {
    return (await orpc.auth.me.call()).actor;
  } catch (error) {
    if (error instanceof ORPCError && error.code === "UNAUTHORIZED") {
      return null;
    }
    throw error;
  }
}

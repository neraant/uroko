import type { ActorType } from "@workspace/contract/auth/auth.schema";
import { getApp } from "@workspace/server/app";
import { headers } from "next/headers";
import { cache } from "react";

export const getActor = cache(async (): Promise<ActorType | null> => {
  // `headers()` goes first: it makes the page dynamic, so `next build` never starts the server app.
  const requestHeaders = await headers();
  return getApp().auth.getActor(requestHeaders, { refresh: false });
});

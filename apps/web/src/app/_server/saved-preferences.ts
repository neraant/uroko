import { getApp } from "@workspace/server/app";
import { cache } from "react";
import { getActor } from "@/app/_server/actor";

export const getSavedPreferences = cache(async () => {
  const actor = await getActor();
  return actor && getApp().modules.profile.api.findPreferences(actor.userId);
});

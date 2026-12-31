import { useSuspenseQuery } from "@tanstack/react-query";
import { MATERIAL_SHOWN_EVENT, materialShownSchema } from "@workspace/contract/call/call.schema";
import { useState } from "react";
import { orpc } from "@/shared/orpc/orpc.client";
import { useChannel } from "@/shared/realtime/use-channel";

export function useShownMaterial(lessonId: string, onShown: () => void): string | null {
  const { data: scope } = useSuspenseQuery(orpc.auth.me.queryOptions());
  const [fileId, setFileId] = useState<string | null>(null);

  useChannel(`lesson:${lessonId}`, {
    onEvent: ({ type, data }) => {
      const shown = type === MATERIAL_SHOWN_EVENT ? materialShownSchema.safeParse(data).data : undefined;
      if (shown && shown.shownBy !== scope.actor.userId) {
        setFileId(shown.fileId);
        onShown();
      }
    },
    onSync: () => {},
    keepWhenHidden: true,
  });

  return fileId;
}

import { useSuspenseQuery } from "@tanstack/react-query";
import { callQuery } from "@/module/call/utils/call.query";
import { useChannel } from "@/shared/realtime/use-channel";

export function useCall(lessonId: string, { keepWhenHidden = false } = {}) {
  const { data: call, refetch } = useSuspenseQuery(callQuery(lessonId));
  useChannel(`lesson:${lessonId}`, {
    onEvent: ({ type }) => type.startsWith("call.") && void refetch(),
    onSync: () => void refetch(),
    keepWhenHidden,
  });

  return { call, refetch };
}

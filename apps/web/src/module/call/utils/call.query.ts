import { type CallDtoType, CallStatus, type CallStatusType } from "@workspace/contract/call/call.schema";
import { orpc } from "@/shared/orpc/orpc.client";

const MIN_DELAY_MS = 5_000;
const MAX_DELAY_MS = 3_600_000;

export const callQuery = (lessonId: string) =>
  orpc.call.get.queryOptions({
    input: { id: lessonId },
    staleTime: 0,
    refetchInterval: ({ state }) => getRefetchDelay(state.data),
  });

const JOINABLE: readonly CallStatusType[] = [CallStatus.Early, CallStatus.Waiting, CallStatus.Open];

export const isJoinable = ({ status }: CallDtoType): boolean => JOINABLE.includes(status);

function getRefetchDelay(call: CallDtoType | undefined): number | false {
  if (call?.status === CallStatus.Waiting) {
    return MIN_DELAY_MS;
  }
  if (call?.status !== CallStatus.Early) {
    return false;
  }
  return Math.min(Math.max(call.opensAt.getTime() - Date.now(), MIN_DELAY_MS), MAX_DELAY_MS);
}

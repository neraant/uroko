import type { CallParticipantType } from "@/module/call/utils/call.connection";

export function getHandQueue<TParticipant extends Pick<CallParticipantType, "id" | "handRaisedAt">>(
  participants: TParticipant[],
): TParticipant[] {
  const toTime = ({ handRaisedAt }: TParticipant) => Date.parse(handRaisedAt ?? "");
  return participants
    .filter(({ handRaisedAt }) => handRaisedAt !== null)
    .sort((a, b) => toTime(a) - toTime(b) || a.id.localeCompare(b.id));
}

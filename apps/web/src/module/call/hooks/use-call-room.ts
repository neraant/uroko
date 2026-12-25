import type { UserRoleType } from "@workspace/contract/auth/auth.schema";
import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { callAttributesSchema } from "@workspace/contract/call/call.schema";
import { type Participant, Room, RoomEvent } from "livekit-client";
import { useEffect, useState } from "react";
import { orpc } from "@/shared/orpc/orpc.client";

export type CallParticipantType = { id: string; name: string; role: UserRoleType | undefined; isYou: boolean };

type CallRoomStateType =
  | { status: "connecting" | "disconnected" }
  | { status: "connected"; participants: CallParticipantType[] }
  | { status: "failed"; error: unknown };

export function useCallRoom(lessonId: string): CallRoomStateType {
  const [state, setState] = useState<CallRoomStateType>({ status: "connecting" });

  useEffect(() => {
    const room = new Room();
    const controller = new AbortController();
    const { signal } = controller;
    const update = (next: CallRoomStateType) => {
      if (!signal.aborted) {
        setState(next);
      }
    };
    const showParticipants = () => update({ status: "connected", participants: listParticipants(room) });

    async function connect() {
      try {
        const { serverUrl, token } = await orpc.call.join.call({ id: lessonId }, { signal });
        if (signal.aborted) {
          return;
        }
        room
          .on(RoomEvent.ParticipantConnected, showParticipants)
          .on(RoomEvent.ParticipantDisconnected, showParticipants);
        await room.connect(serverUrl, token).catch(() => {
          throw new CallConnectionError();
        });
        room.on(RoomEvent.Disconnected, () => update({ status: "disconnected" }));
        showParticipants();
      } catch (error) {
        update({ status: "failed", error });
      }
    }

    void connect();
    return () => {
      controller.abort();
      void room.disconnect();
    };
  }, [lessonId]);

  return state;
}

class CallConnectionError extends Error {
  readonly code = CallErrorCode.VideoUnavailable;
}

function listParticipants({ localParticipant, remoteParticipants }: Room): CallParticipantType[] {
  const toItem = ({ identity, name, attributes }: Participant, isYou: boolean): CallParticipantType => ({
    id: identity,
    name: name ?? "",
    role: callAttributesSchema.safeParse(attributes).data?.role,
    isYou,
  });
  return [
    toItem(localParticipant, true),
    ...[...remoteParticipants.values()].map((participant) => toItem(participant, false)),
  ];
}

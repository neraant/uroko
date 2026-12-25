import type { EventApi } from "@fullcalendar/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@workspace/design-system/components/ui/toast";
import { getBusySlot } from "@/module/lesson/utils/calendar-event";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const MINUTE_MS = 60_000;

type MovedEventType = { event: EventApi; revert: () => void };

export function useMoveEvent(): (moved: MovedEventType) => void {
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const moveBusySlot = useMutation(orpc.lesson.updateBusySlot.mutationOptions());
  const moveLesson = useMutation(orpc.lesson.move.mutationOptions());

  return ({ event, revert }) => {
    const { start, end } = event;
    if (!start || !end) {
      return revert();
    }
    const onError = (error: Error) => {
      revert();
      toast.add({ type: "error", title: toErrorMessage(error) });
    };
    const busySlot = getBusySlot(event);
    if (busySlot) {
      moveBusySlot.mutate(
        { id: busySlot.id, title: busySlot.title, startsAt: start, endsAt: end },
        {
          onSuccess: () => void queryClient.invalidateQueries({ queryKey: orpc.lesson.calendar.key() }),
          onError,
        },
      );
      return;
    }
    moveLesson.mutate(
      {
        id: event.id,
        startsAt: start,
        durationMinutes: Math.round((end.getTime() - start.getTime()) / MINUTE_MS),
      },
      {
        onSuccess: () => void queryClient.invalidateQueries({ queryKey: orpc.lesson.key() }),
        onError,
      },
    );
  };
}

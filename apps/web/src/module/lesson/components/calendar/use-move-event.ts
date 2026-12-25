import type { EventApi } from "@fullcalendar/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@workspace/design-system/components/ui/toast";
import { getBusySlot } from "@/module/lesson/utils/calendar-event";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type MovedEventType = { event: EventApi; revert: () => void };

export function useMoveEvent(): (moved: MovedEventType) => void {
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const moveBusySlot = useMutation(orpc.lesson.updateBusySlot.mutationOptions());

  return ({ event, revert }) => {
    const busySlot = getBusySlot(event);
    const { start, end } = event;
    if (!busySlot || !start || !end) {
      return revert();
    }
    moveBusySlot.mutate(
      { id: busySlot.id, title: busySlot.title, startsAt: start, endsAt: end },
      {
        onSuccess: () => void queryClient.invalidateQueries({ queryKey: orpc.lesson.calendar.key() }),
        onError: (error) => {
          revert();
          toast.add({ type: "error", title: toErrorMessage(error) });
        },
      },
    );
  };
}

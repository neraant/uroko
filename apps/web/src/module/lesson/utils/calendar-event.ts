import type { EventApi, EventInput } from "@fullcalendar/react";
import type { BusySlotDtoType } from "@workspace/contract/lesson/busy-slot.schema";
import type { CalendarLessonDtoType } from "@workspace/contract/lesson/calendar.schema";
import { LessonStatus, type LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import { routes } from "@/shared/routes.const";

const LESSON_COLOR = {
  [LessonStatus.Scheduled]: { color: "var(--primary)", contrastColor: "var(--primary-foreground)" },
  [LessonStatus.Completed]: { color: "var(--mint)", contrastColor: "var(--ink)" },
  [LessonStatus.Cancelled]: { color: "var(--muted)", contrastColor: "var(--muted-foreground)" },
} satisfies Record<LessonStatusType, object>;

type CalendarEventTextsType = { cancelled: string; busy: string };

export function toLessonEvent(
  { id, startsAt, endsAt, status, name, topic }: CalendarLessonDtoType,
  texts: CalendarEventTextsType,
  isEditable: boolean,
): EventInput {
  const isCancelled = status === LessonStatus.Cancelled;
  return {
    id,
    start: startsAt,
    end: endsAt,
    title: [name, topic, isCancelled && texts.cancelled].filter(Boolean).join(" · "),
    url: `${routes.lessons}/${id}`,
    className: isCancelled ? "line-through" : "",
    editable: isEditable && status === LessonStatus.Scheduled,
    ...LESSON_COLOR[status],
  };
}

export function toBusyEvent(slot: BusySlotDtoType, texts: CalendarEventTextsType): EventInput {
  return {
    id: slot.id,
    start: slot.startsAt,
    end: slot.endsAt,
    title: slot.title || texts.busy,
    color: "var(--secondary)",
    contrastColor: "var(--secondary-foreground)",
    editable: true,
    interactive: true,
    extendedProps: { busySlot: slot },
  };
}

export function getBusySlot(event: EventApi): BusySlotDtoType | undefined {
  return event.extendedProps.busySlot as BusySlotDtoType | undefined;
}

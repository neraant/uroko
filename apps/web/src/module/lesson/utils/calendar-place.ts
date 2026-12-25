import type { CalendarApi } from "@fullcalendar/react";
import { z } from "zod";

export const CALENDAR_VIEWS = ["day", "week", "month", "list"] as const;
export type CalendarViewType = (typeof CALENDAR_VIEWS)[number];

export const LIBRARY_VIEW = {
  day: "timeGridDay",
  week: "timeGridWeek",
  month: "dayGridMonth",
  list: "listMonth",
} as const satisfies Record<CalendarViewType, string>;

const placeSchema = z.object({
  view: z.enum(CALENDAR_VIEWS).optional().catch(undefined),
  date: z.iso.date().optional().catch(undefined),
  student: z.uuid().optional().catch(undefined),
  group: z.uuid().optional().catch(undefined),
  cancelled: z.literal("hidden").optional().catch(undefined),
});
export type CalendarPlaceType = z.infer<typeof placeSchema>;

export function readPlace(params: URLSearchParams): CalendarPlaceType {
  return placeSchema.parse(Object.fromEntries(params));
}

export function changePlace(changes: Partial<CalendarPlaceType>): void {
  const params = new URLSearchParams(window.location.search);
  for (const [name, value] of Object.entries(changes)) {
    if (value === undefined) {
      params.delete(name);
    } else {
      params.set(name, value);
    }
  }
  window.history.replaceState(null, "", `?${params}`);
}

export function toCalendarView(libraryView: string | undefined): CalendarViewType | undefined {
  return CALENDAR_VIEWS.find((view) => LIBRARY_VIEW[view] === libraryView);
}

export function rememberDates(calendar: CalendarApi): void {
  changePlace({ view: toCalendarView(calendar.view.type), date: calendar.formatIso(calendar.getDate(), true) });
}

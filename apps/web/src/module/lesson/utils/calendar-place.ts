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
});

export function readPlace(params: URLSearchParams): z.infer<typeof placeSchema> {
  return placeSchema.parse(Object.fromEntries(params));
}

export function toCalendarView(libraryView: string | undefined): CalendarViewType | undefined {
  return CALENDAR_VIEWS.find((view) => LIBRARY_VIEW[view] === libraryView);
}

export function rememberPlace(calendar: CalendarApi): void {
  const params = new URLSearchParams(window.location.search);
  params.set("view", toCalendarView(calendar.view.type) ?? "week");
  params.set("date", calendar.formatIso(calendar.getDate(), true));
  window.history.replaceState(null, "", `?${params}`);
}

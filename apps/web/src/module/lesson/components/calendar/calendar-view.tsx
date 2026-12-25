"use client";

import FullCalendar, { useCalendarController } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import ruLocale from "@fullcalendar/react/locales/ru";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Tabs, TabsContent } from "@workspace/design-system/components/ui/tabs";
import { cn } from "@workspace/design-system/lib/utils";
import { useSearchParams } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useState } from "react";
import { CalendarToolbar } from "@/module/lesson/components/calendar/calendar-toolbar";
import { CALENDAR_HEIGHT } from "@/module/lesson/utils/calendar-height.const";
import { LIBRARY_VIEW, readPlace, rememberPlace, toCalendarView } from "@/module/lesson/utils/calendar-place";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@/module/lesson/components/calendar/calendar.css";

const PLUGINS = [timeGridPlugin, dayGridPlugin, listPlugin, classicThemePlugin];
const TIME_FORMAT = { hour: "numeric", minute: "2-digit" } as const;
const VIEW_OPTIONS = {
  [LIBRARY_VIEW.week]: { titleFormat: { day: "numeric", month: "short", year: "numeric" } },
} as const;
const PHONE_QUERY = "(max-width: 767px)";

export function CalendarView() {
  const t = useTranslations("lesson.calendar");
  const locale = useLocale();
  const timeZone = useTimeZone();
  const searchParams = useSearchParams();
  const controller = useCalendarController();
  const [initial] = useState(() => {
    const { view, date } = readPlace(searchParams);
    return { view: view ?? (window.matchMedia(PHONE_QUERY).matches ? "day" : "week"), date };
  });
  const view = toCalendarView(controller.view?.type) ?? initial.view;

  return (
    <Tabs value={view} onValueChange={(next: typeof view) => controller.changeView(LIBRARY_VIEW[next])}>
      <CalendarToolbar controller={controller} />
      <TabsContent
        value={view}
        className={cn(CALENDAR_HEIGHT, "overflow-hidden rounded-xl border-(length:--stroke) border-border bg-card")}
      >
        <FullCalendar
          controller={controller}
          plugins={PLUGINS}
          initialView={LIBRARY_VIEW[initial.view]}
          initialDate={initial.date}
          datesSet={({ view: { calendar } }) => rememberPlace(calendar)}
          locales={[ruLocale]}
          locale={locale}
          timeZone={timeZone}
          height="100%"
          borderless
          allDaySlot={false}
          slotHeaderFormat={TIME_FORMAT}
          eventTimeFormat={TIME_FORMAT}
          views={VIEW_OPTIONS}
          scrollTime="08:00"
          nowIndicator
          dayMaxEvents
          navLinks
          navLinkDayClick={LIBRARY_VIEW.day}
          noEventsContent={
            <EmptyState
              illustration={<ScheduleIllustration />}
              title={t("empty.title")}
              titleAs="h3"
              description={t("empty.description")}
            />
          }
        />
      </TabsContent>
    </Tabs>
  );
}

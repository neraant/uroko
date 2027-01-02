"use client";

import FullCalendar, {
  type DateClickInfo,
  type DatesSetInfo,
  type EventClickInfo,
  useCalendarController,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import ruLocale from "@fullcalendar/react/locales/ru";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Tabs, TabsContent } from "@workspace/design-system/components/ui/tabs";
import { cn } from "@workspace/design-system/lib/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { use, useRef, useState } from "react";
import { browser } from "react-dom";
import { BusySlotDialog } from "@/module/lesson/components/calendar/busy-slot-dialog";
import type { BusySlotDraftType } from "@/module/lesson/components/calendar/busy-slot-form";
import { CalendarFilters } from "@/module/lesson/components/calendar/calendar-filters";
import { CalendarToolbar } from "@/module/lesson/components/calendar/calendar-toolbar";
import { useMoveEvent } from "@/module/lesson/components/calendar/use-move-event";
import { getBusySlot, toBusyEvent, toLessonEvent } from "@/module/lesson/utils/calendar-event";
import { CALENDAR_HEIGHT } from "@/module/lesson/utils/calendar-height.const";
import { LIBRARY_VIEW, readPlace, rememberDates, toCalendarView } from "@/module/lesson/utils/calendar-place";
import { getMonthRange } from "@/module/lesson/utils/calendar-range";
import { toAudienceKey } from "@/shared/audience/audience.key";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@/module/lesson/components/calendar/calendar.css";

const PLUGINS = [timeGridPlugin, dayGridPlugin, listPlugin, interactionPlugin, classicThemePlugin];
const TIME_FORMAT = { hour: "numeric", minute: "2-digit" } as const;
const VIEW_OPTIONS = {
  [LIBRARY_VIEW.week]: { titleFormat: { day: "numeric", month: "short", year: "numeric" } },
} as const;
const PHONE_QUERY = "(max-width: 767px)";
const HOUR_MS = 3_600_000;

function getNextHour(): Date {
  return new Date(Math.ceil(Date.now() / HOUR_MS) * HOUR_MS);
}

export function CalendarView() {
  use(browser());
  const t = useTranslations("lesson.calendar");
  const locale = useLocale();
  const timeZone = useTimeZone();
  const router = useRouter();
  const place = readPlace(useSearchParams());
  const controller = useCalendarController();
  const moveEvent = useMoveEvent();
  const [initialView] = useState(
    () => place.view ?? (window.matchMedia(PHONE_QUERY).matches ? ("day" as const) : ("week" as const)),
  );
  const isOpenedRef = useRef(false);
  const [busyDraft, setBusyDraft] = useState<BusySlotDraftType | null>(null);
  const view = toCalendarView(controller.view?.type) ?? initialView;

  const { data: scope } = useSuspenseQuery(orpc.auth.me.queryOptions());
  const isTutor = scope.workspace.role === UserRole.Tutor;
  const { data: calendar } = useSuspenseQuery(
    orpc.lesson.calendar.queryOptions({
      input: {
        ...getMonthRange(place.date ?? new Date().toISOString()),
        studentId: place.student,
        groupId: place.group,
      },
    }),
  );

  const texts = { cancelled: t("cancelled"), busy: t("busy") };
  const lessons = calendar.lessons.filter(
    ({ status }) => place.cancelled !== "hidden" || status !== LessonStatus.Cancelled,
  );
  const events = [
    ...lessons.map((lesson) => toLessonEvent(lesson, texts, isTutor)),
    ...calendar.busySlots.map((slot) => toBusyEvent(slot, texts)),
  ];

  // Next.js drops a navigation in progress when the address is replaced, so opening the calendar must not replace it.
  function rememberChangedDates({ view: { calendar: api } }: DatesSetInfo) {
    if (isOpenedRef.current) {
      rememberDates(api);
    }
    isOpenedRef.current = true;
  }

  function openEvent({ event, jsEvent }: EventClickInfo) {
    const busySlot = getBusySlot(event);
    if (busySlot) {
      setBusyDraft(busySlot);
    } else if (!jsEvent.metaKey && !jsEvent.ctrlKey) {
      jsEvent.preventDefault();
      router.push(event.url);
    }
  }

  function markBusy() {
    const startsAt = getNextHour();
    setBusyDraft({ title: null, startsAt, endsAt: new Date(startsAt.getTime() + HOUR_MS) });
  }

  function createAt({ date }: DateClickInfo) {
    if (!isTutor) {
      return;
    }
    const audience = place.group
      ? toAudienceKey("group", place.group)
      : place.student
        ? toAudienceKey("student", place.student)
        : undefined;
    const params = new URLSearchParams({ start: date.toISOString() });
    if (audience) {
      params.set("with", audience);
    }
    router.push(`${routes.newLesson}?${params}`);
  }

  return (
    <Tabs value={view} onValueChange={(next: typeof view) => controller.changeView(LIBRARY_VIEW[next])}>
      <CalendarToolbar controller={controller} />
      <Row>
        <CalendarFilters place={place} isTutor={isTutor} />
        {isTutor && (
          <Button variant="outline" onClick={markBusy}>
            {t("markBusy")}
          </Button>
        )}
      </Row>
      <TabsContent
        value={view}
        className={cn(CALENDAR_HEIGHT, "overflow-hidden rounded-xl border-(length:--stroke) border-border bg-card")}
      >
        <FullCalendar
          controller={controller}
          plugins={PLUGINS}
          initialView={LIBRARY_VIEW[initialView]}
          initialDate={place.date}
          datesSet={rememberChangedDates}
          events={events}
          eventClick={openEvent}
          dateClick={createAt}
          editable={isTutor}
          eventDrop={moveEvent}
          eventResize={moveEvent}
          locales={[ruLocale]}
          locale={locale}
          closeHint={t("hints.close")}
          eventsHint={t("hints.events")}
          timedText={t("hints.timed")}
          navLinkHint={(date) => t("hints.openDay", { date })}
          moreLinkHint={(count) => t("hints.showMore", { count })}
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
      <BusySlotDialog draft={busyDraft} onClose={() => setBusyDraft(null)} />
    </Tabs>
  );
}

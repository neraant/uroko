"use client";

import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { cn } from "@workspace/design-system/lib/utils";
import dynamic from "next/dynamic";
import { CALENDAR_HEIGHT } from "@/module/lesson/utils/calendar-height.const";

const CalendarView = dynamic(
  () => import("@/module/lesson/components/calendar/calendar-view").then((file) => file.CalendarView),
  { ssr: false, loading: LessonCalendarSkeleton },
);

export function LessonCalendar() {
  return <CalendarView />;
}

function LessonCalendarSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className={cn(CALENDAR_HEIGHT, "rounded-xl")} />
    </div>
  );
}

LessonCalendar.Skeleton = LessonCalendarSkeleton;

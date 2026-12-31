"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import type { CalendarLessonDtoType } from "@workspace/contract/lesson/calendar.schema";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useNow, useTimeZone, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { LessonStatusBadge } from "@/module/lesson/components/lesson-status-badge";
import { getUpcomingRange, groupUpcoming, type UpcomingLessonsType } from "@/module/lesson/utils/upcoming-lessons";
import { LinkRow, LinkRows } from "@/shared/layout/link-rows";
import { JoinCallLink } from "@/shared/lesson/join-call-link";
import { JoinMeetLink } from "@/shared/lesson/join-meet-link";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const MINUTE_MS = 60_000;

function useUpcomingLessons(): UpcomingLessonsType {
  const now = useNow({ updateInterval: MINUTE_MS });
  const timeZone = useTimeZone() ?? "UTC";
  const { data } = useSuspenseQuery(
    orpc.lesson.calendar.queryOptions({ input: getUpcomingRange(now, timeZone), staleTime: 0 }),
  );
  return groupUpcoming(data.lessons, now, timeZone);
}

export function TodayLessons() {
  use(browser());
  const t = useTranslations("lesson.upcoming");
  const { today, nextCallId } = useUpcomingLessons();

  if (today.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("today.empty")}
      </Typography>
    );
  }
  return <LessonRows lessons={today} nextCallId={nextCallId} />;
}

TodayLessons.Skeleton = LinkRows.Skeleton;

export function NextDaysLessons() {
  use(browser());
  const t = useTranslations("lesson.upcoming");
  const format = useFormatter();
  const { laterDays, nextCallId } = useUpcomingLessons();

  if (laterDays.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("nextDays.empty")}
      </Typography>
    );
  }
  return (
    <Column gap="lg">
      {laterDays.map(({ date, isTomorrow, lessons }) => (
        <div key={date}>
          <Typography as="h3" variant="label" color="muted" className="first-letter:uppercase">
            {isTomorrow
              ? t("tomorrow")
              : format.dateTime(new Date(`${date}T00:00:00Z`), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  timeZone: "UTC",
                })}
          </Typography>
          <LessonRows lessons={lessons} nextCallId={nextCallId} />
        </div>
      ))}
    </Column>
  );
}

NextDaysLessons.Skeleton = LinkRows.Skeleton;

type LessonRowsProps = {
  lessons: CalendarLessonDtoType[];
  nextCallId: string | null;
};

function LessonRows({ lessons, nextCallId }: LessonRowsProps) {
  const t = useTranslations("lesson.create.formats");
  const format = useFormatter();

  return (
    <LinkRows>
      {lessons.map(({ id, name, topic, startsAt, endsAt, format: place, meetUrl, status }) => (
        <LinkRow
          key={id}
          href={`${routes.lessons}/${id}`}
          title={name}
          description={[
            format.dateTimeRange(startsAt, endsAt, "time"),
            topic,
            place === LessonFormat.Uroko ? null : t(place),
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          {id === nextCallId && (
            <div className="relative">
              {meetUrl === null ? <JoinCallLink lessonId={id} /> : <JoinMeetLink meetUrl={meetUrl} />}
            </div>
          )}
          {status === LessonStatus.Completed && <LessonStatusBadge status={status} />}
        </LinkRow>
      ))}
    </LinkRows>
  );
}

import { Row } from "@workspace/design-system/components/layout/row";
import { Label } from "@workspace/design-system/components/ui/label";
import { Switch } from "@workspace/design-system/components/ui/switch";
import { useTranslations } from "next-intl";
import { Suspense, useId } from "react";
import { AudienceFilter } from "@/module/lesson/components/calendar/audience-filter";
import { type CalendarPlaceType, changePlace } from "@/module/lesson/utils/calendar-place";

type CalendarFiltersProps = {
  place: CalendarPlaceType;
  isTutor: boolean;
};

export function CalendarFilters({ place, isTutor }: CalendarFiltersProps) {
  const t = useTranslations("lesson.calendar.filter");
  const switchId = useId();

  return (
    <Row gap="lg" className="min-w-full flex-1 sm:min-w-0">
      {isTutor && (
        <Suspense fallback={<AudienceFilter.Skeleton />}>
          <AudienceFilter student={place.student} group={place.group} />
        </Suspense>
      )}
      <Row gap="sm" wrap={false}>
        <Switch
          id={switchId}
          checked={place.cancelled !== "hidden"}
          onCheckedChange={(isShown) => changePlace({ cancelled: isShown ? undefined : "hidden" })}
        />
        <Label htmlFor={switchId}>{t("cancelled")}</Label>
      </Row>
    </Row>
  );
}

import { Row } from "@workspace/design-system/components/layout/row";
import { Label } from "@workspace/design-system/components/ui/label";
import { Switch } from "@workspace/design-system/components/ui/switch";
import { useTranslations } from "next-intl";
import { useId } from "react";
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
    <Row gap="lg" className="flex-1">
      {isTutor && <AudienceFilter student={place.student} group={place.group} />}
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

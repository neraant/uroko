import type { CalendarController } from "@fullcalendar/react";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { TabsList, TabsTrigger } from "@workspace/design-system/components/ui/tabs";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { CALENDAR_VIEWS } from "@/module/lesson/utils/calendar-place";

type CalendarToolbarProps = {
  controller: CalendarController;
};

export function CalendarToolbar({ controller }: CalendarToolbarProps) {
  const t = useTranslations("lesson.calendar");

  return (
    <Row justify="between">
      <Row gap="sm">
        <Button
          variant="outline"
          disabled={controller.getButtonState().today.isDisabled}
          onClick={() => controller.today()}
        >
          {t("today")}
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("previous")} onClick={() => controller.prev()}>
          <ChevronLeftIcon />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("next")} onClick={() => controller.next()}>
          <ChevronRightIcon />
        </Button>
        <Typography as="h2" variant="heading-sm" aria-live="polite" className="first-letter:uppercase">
          {controller.view?.title}
        </Typography>
      </Row>
      <TabsList aria-label={t("view")}>
        {CALENDAR_VIEWS.map((view) => (
          <TabsTrigger key={view} value={view}>
            {t(`views.${view}`)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Row>
  );
}

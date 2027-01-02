import { useSuspenseQueries } from "@tanstack/react-query";
import { Combobox } from "@workspace/design-system/components/ui/combobox";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { type CalendarPlaceType, changePlace } from "@/module/lesson/utils/calendar-place";
import { orpc } from "@/shared/orpc/orpc.client";

type AudienceFilterProps = Pick<CalendarPlaceType, "student" | "group">;

export function AudienceFilter({ student, group }: AudienceFilterProps) {
  const t = useTranslations("lesson.calendar.filter");
  const [students, groups] = useSuspenseQueries({
    queries: [orpc.student.options.queryOptions(), orpc.group.options.queryOptions()],
  });

  function select(id: string | null) {
    const isGroup = groups.data.some((option) => option.id === id);
    changePlace({ student: isGroup ? undefined : (id ?? undefined), group: isGroup ? (id ?? undefined) : undefined });
  }

  return (
    <Combobox
      aria-label={t("audience")}
      placeholder={t("everyone")}
      className="w-full sm:w-64"
      options={[
        ...students.data.map(({ id, name }) => ({ value: id, label: name })),
        ...groups.data.map(({ id, name }) => ({ value: id, label: name, description: t("group") })),
      ]}
      value={student ?? group ?? null}
      onValueChange={select}
    />
  );
}

function AudienceFilterSkeleton() {
  return <Skeleton className="h-10 w-full rounded-xl sm:w-64" />;
}

AudienceFilter.Skeleton = AudienceFilterSkeleton;

import {
  type HomeworkListItemType,
  HomeworkView,
  HomeworkWorkStatus,
} from "@workspace/contract/homework/homework.schema";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { useFormatter, useTranslations } from "next-intl";
import { LinkCard } from "@/module/homework/components/link-card";
import { routes } from "@/shared/routes.const";

type HomeworkItemProps = {
  homework: HomeworkListItemType;
};

export function HomeworkItem({ homework }: HomeworkItemProps) {
  const t = useTranslations("homework.list");
  const format = useFormatter();
  const { id, view, title, dueAt, createdAt, group, works } = homework;
  const done = works.filter(({ status }) => status !== HomeworkWorkStatus.Assigned).length;
  const audience = group?.name ?? works.map(({ studentName }) => studentName).join(", ");

  return (
    <LinkCard
      href={`${routes.homework}/${id}`}
      title={title}
      details={[
        audience,
        dueAt
          ? t("due", { date: format.dateTime(dueAt, "dateTime") })
          : t("created", { date: format.dateTime(createdAt, "date") }),
      ]}
    >
      {view === HomeworkView.Assigned && (
        <Badge variant="secondary">{t("submitted", { done, total: works.length })}</Badge>
      )}
    </LinkCard>
  );
}

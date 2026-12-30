import type { NotificationDtoType } from "@workspace/contract/notification/notification-center.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

type NotificationItemProps = {
  notification: NotificationDtoType;
  onOpen: () => void;
};

export function NotificationItem({ notification, onOpen }: NotificationItemProps) {
  const { title, paragraphs, path, isRead, createdAt } = notification;
  const t = useTranslations("notification.center");
  const format = useFormatter();

  return (
    <li>
      <Card className="relative transition-colors hover:bg-muted">
        <Column gap="xs">
          <Row gap="sm" justify="between" align="start" wrap={false}>
            <Typography as="h3" variant="label" className="min-w-0 flex-1 break-words">
              <Link
                href={path}
                onClick={onOpen}
                className="rounded-2xl outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring"
              >
                {title}
              </Link>
            </Typography>
            {!isRead && (
              <span role="img" aria-label={t("unread")} className="mt-1 size-2.5 shrink-0 rounded-full bg-coral" />
            )}
          </Row>
          {paragraphs.map((paragraph, index) => (
            <Typography key={index} variant="text-sm" color="muted" className="break-words whitespace-pre-line">
              {paragraph}
            </Typography>
          ))}
          <time dateTime={createdAt.toISOString()} className="text-xs text-muted-foreground">
            {format.dateTime(createdAt, "dateTime")}
          </time>
        </Column>
      </Card>
    </li>
  );
}

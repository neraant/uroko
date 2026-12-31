import { Badge } from "@workspace/design-system/components/ui/badge";
import { useTranslations } from "next-intl";

type UnreadCountProps = { count: number; className?: string };

export function UnreadCount({ count, className }: UnreadCountProps) {
  const t = useTranslations("chat.list");

  return (
    count > 0 && (
      <Badge className={className}>
        <span aria-hidden>{count}</span>
        <span className="sr-only">{t("unread", { count })}</span>
      </Badge>
    )
  );
}

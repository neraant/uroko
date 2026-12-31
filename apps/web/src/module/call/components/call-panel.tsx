import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { Maximize2Icon, Minimize2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { PropsWithChildren } from "react";

type CallPanelProps = PropsWithChildren<{
  title: string;
  isEnlarged: boolean;
  onToggleSize?: () => void;
  className?: string;
}>;

export function CallPanel({ title, isEnlarged, onToggleSize, className, children }: CallPanelProps) {
  const t = useTranslations("call.panels");
  const SizeIcon = isEnlarged ? Minimize2Icon : Maximize2Icon;

  return (
    <Card as="section" aria-label={title} padding="none" gap="none" className={className}>
      <Row justify="between" wrap={false} className="min-h-12 shrink-0 border-b border-border py-2 pr-2 pl-4">
        <Typography as="h2" variant="heading-sm">
          {title}
        </Typography>
        {onToggleSize && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="max-md:hidden"
            aria-label={isEnlarged ? t("shrink", { panel: title }) : t("enlarge", { panel: title })}
            onClick={onToggleSize}
          >
            <SizeIcon aria-hidden />
          </Button>
        )}
      </Row>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">{children}</div>
    </Card>
  );
}

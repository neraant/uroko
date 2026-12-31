import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { useTranslations } from "next-intl";
import type { CallPanelContentType } from "@/module/call/components/call-workspace";
import type { CallPanelIdType } from "@/module/call/utils/call-panels";

type PanelButtonsProps = {
  panels: CallPanelContentType[];
  visible: readonly CallPanelIdType[];
  onToggle: (id: CallPanelIdType) => void;
};

export function PanelButtons({ panels, visible, onToggle }: PanelButtonsProps) {
  const t = useTranslations("call.panels");

  return (
    <Row role="group" aria-label={t("title")} gap="sm" wrap={false} className="max-md:w-full max-md:gap-1">
      {panels.map(({ id, title, icon: Icon, badge }) => (
        <Button
          key={id}
          variant={visible.includes(id) ? "secondary" : "outline"}
          aria-pressed={visible.includes(id)}
          onClick={() => onToggle(id)}
          className="relative max-md:h-12 max-md:min-w-0 max-md:flex-1 max-md:flex-col max-md:gap-0.5 max-md:px-0.5 max-md:text-[0.6875rem]"
        >
          <Icon aria-hidden />
          <span className="max-w-full truncate">{title}</span>
          {!visible.includes(id) && badge && (
            <span className="max-md:absolute max-md:top-0.5 max-md:right-0.5">{badge}</span>
          )}
        </Button>
      ))}
    </Row>
  );
}

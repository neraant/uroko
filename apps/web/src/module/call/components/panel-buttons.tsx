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
    <Row role="group" aria-label={t("title")} gap="sm" wrap={false} className="max-md:w-full">
      {panels.map(({ id, title, icon: Icon }) => (
        <Button
          key={id}
          variant={visible.includes(id) ? "secondary" : "outline"}
          aria-pressed={visible.includes(id)}
          onClick={() => onToggle(id)}
          className="max-md:h-12 max-md:min-w-0 max-md:flex-1 max-md:flex-col max-md:gap-0.5 max-md:px-1 max-md:text-xs"
        >
          <Icon aria-hidden />
          {title}
        </Button>
      ))}
    </Row>
  );
}

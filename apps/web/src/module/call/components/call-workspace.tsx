import { Row } from "@workspace/design-system/components/layout/row";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useIsMobile } from "@workspace/design-system/hooks/use-mobile";
import { cn } from "@workspace/design-system/lib/utils";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Activity, type ReactNode, useState } from "react";
import { CallPanel } from "@/module/call/components/call-panel";
import { PanelButtons } from "@/module/call/components/panel-buttons";
import {
  type CallPanelIdType,
  CLOSED_PANELS,
  getMainPanel,
  getVisiblePanels,
  togglePanel,
  toggleSize,
  PANELS_WITHOUT_VIDEO,
} from "@/module/call/utils/call-panels";

export type CallPanelContentType = { id: CallPanelIdType; title: string; icon: LucideIcon; content: ReactNode };

const ROWS = ["", "md:grid-rows-1", "md:grid-rows-2", "md:grid-rows-3", "md:grid-rows-4"];
const MAIN_PLACE = "md:col-start-1 md:row-span-full";
const SIDE_PLACE = "md:col-start-2";

type CallWorkspaceProps = {
  notices: ReactNode;
  video?: ReactNode;
  controls: ReactNode;
  panels: CallPanelContentType[];
};

export function CallWorkspace({ notices, video, controls, panels }: CallWorkspaceProps) {
  const t = useTranslations("call.panels");
  const hasVideo = video !== undefined;
  const isPhone = useIsMobile();
  const [state, setState] = useState(hasVideo ? CLOSED_PANELS : PANELS_WITHOUT_VIDEO);
  const [opened, setOpened] = useState<ReadonlySet<CallPanelIdType>>(new Set(state.open));
  const visible = getVisiblePanels(state, isPhone);
  const main = getMainPanel(state, { isPhone, hasVideo });
  const sideCount = hasVideo ? visible.length : visible.length - 1;

  function toggle(id: CallPanelIdType) {
    setState(togglePanel(state, id, isPhone));
    setOpened(new Set([...opened, id]));
  }

  return (
    <div className="fixed inset-0 z-10 flex flex-col gap-4 bg-background p-4">
      <div className="flex max-h-1/3 shrink-0 flex-col gap-2 overflow-y-auto not-has-[>:not(:empty)]:hidden">
        {notices}
      </div>
      <div
        data-split={sideCount > 0 || undefined}
        className={cn(
          "group/workspace grid min-h-0 flex-1 gap-4",
          hasVideo && visible.length > 0 && "max-md:grid-rows-[minmax(0,1fr)_minmax(0,2fr)]",
          sideCount > 0 && "md:grid-cols-[minmax(0,1fr)_clamp(18rem,30%,26rem)]",
          ROWS[Math.max(sideCount, 0)],
        )}
      >
        {hasVideo && (
          <div className={cn("@container min-h-0 overflow-y-auto", main ? SIDE_PLACE : MAIN_PLACE)}>{video}</div>
        )}
        {!hasVideo && visible.length === 0 && (
          <Typography color="muted" className="self-center text-center">
            {t("allClosed")}
          </Typography>
        )}
        {panels
          .filter(({ id }) => opened.has(id))
          .map(({ id, title, content }) => (
            <Activity key={id} mode={visible.includes(id) ? "visible" : "hidden"}>
              <CallPanel
                title={title}
                isEnlarged={main === id}
                onToggleSize={hasVideo || main !== id ? () => setState(toggleSize(state, id)) : undefined}
                className={cn("min-h-0 min-w-0", main === id ? MAIN_PLACE : SIDE_PLACE)}
              >
                {content}
              </CallPanel>
            </Activity>
          ))}
      </div>
      <Row justify="center" className="shrink-0">
        <PanelButtons panels={panels} visible={visible} onToggle={toggle} />
        {controls}
      </Row>
    </div>
  );
}

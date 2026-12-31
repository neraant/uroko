import { useIsMobile } from "@workspace/design-system/hooks/use-mobile";
import { useState } from "react";
import {
  type CallPanelIdType,
  type CallPanelsType,
  CLOSED_PANELS,
  getVisiblePanels,
  showPanel,
  togglePanel,
  toggleSize,
} from "@/module/call/utils/call-panels";

export type CallPanelsLayoutType = ReturnType<typeof useCallPanels>;

export function useCallPanels() {
  const isPhone = useIsMobile();
  const [state, setState] = useState(CLOSED_PANELS);
  const [opened, setOpened] = useState<ReadonlySet<CallPanelIdType>>(new Set());

  function open(id: CallPanelIdType, change: (panels: CallPanelsType) => CallPanelsType) {
    setState(change);
    setOpened((ids) => new Set([...ids, id]));
  }

  return {
    visible: getVisiblePanels(state, isPhone),
    enlarged: isPhone ? null : state.enlarged,
    opened,
    toggle: (id: CallPanelIdType) => open(id, (panels) => togglePanel(panels, id, isPhone)),
    show: (id: CallPanelIdType) => open(id, (panels) => showPanel(panels, id, isPhone)),
    toggleSize: (id: CallPanelIdType) => setState((panels) => toggleSize(panels, id)),
  };
}

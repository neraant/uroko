export type CallPanelIdType = "board" | "materials" | "plan" | "chat" | "shown";

export type CallPanelsType = {
  open: readonly CallPanelIdType[];
  enlarged: CallPanelIdType | null;
};

export const CLOSED_PANELS: CallPanelsType = { open: [], enlarged: null };

export const PANELS_WITHOUT_VIDEO: CallPanelsType = { open: ["chat", "board"], enlarged: "board" };

export function getVisiblePanels({ open }: CallPanelsType, isPhone: boolean): readonly CallPanelIdType[] {
  return isPhone ? open.slice(-1) : open;
}

export function getMainPanel(
  { open, enlarged }: CallPanelsType,
  { isPhone, hasVideo }: { isPhone: boolean; hasVideo: boolean },
): CallPanelIdType | null {
  if (isPhone) {
    return null;
  }
  return enlarged ?? (hasVideo ? null : (open[0] ?? null));
}

export function togglePanel(panels: CallPanelsType, id: CallPanelIdType, isPhone: boolean): CallPanelsType {
  const visible = getVisiblePanels(panels, isPhone);
  const others = isPhone ? [] : visible.filter((other) => other !== id);
  const open = visible.includes(id) ? others : [...others, id];
  return { open, enlarged: open.find((other) => other === panels.enlarged) ?? null };
}

export function showPanel(panels: CallPanelsType, id: CallPanelIdType, isPhone: boolean): CallPanelsType {
  const isVisible = getVisiblePanels(panels, isPhone).includes(id);
  return { ...(isVisible ? panels : togglePanel(panels, id, isPhone)), enlarged: id };
}

export function toggleSize(panels: CallPanelsType, id: CallPanelIdType): CallPanelsType {
  return { ...panels, enlarged: panels.enlarged === id ? null : id };
}

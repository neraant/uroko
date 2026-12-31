import { describe, expect, it } from "vitest";
import {
  type CallPanelIdType,
  type CallPanelsType,
  CLOSED_PANELS,
  getMainPanel,
  getVisiblePanels,
  showPanel,
  togglePanel,
  toggleSize,
  PANELS_WITHOUT_VIDEO,
} from "@/module/call/utils/call-panels";

const openPanels = (ids: CallPanelIdType[], isPhone: boolean): CallPanelsType =>
  ids.reduce((panels, id) => togglePanel(panels, id, isPhone), CLOSED_PANELS);

describe("call panels", () => {
  it("opens several panels on a computer and closes them one by one", () => {
    const panels = openPanels(["board", "chat"], false);
    expect(getVisiblePanels(panels, false)).toEqual(["board", "chat"]);
    expect(togglePanel(panels, "board", false).open).toEqual(["chat"]);
  });

  it("replaces the open panel on a phone and closes it with the same button", () => {
    const panels = openPanels(["board", "chat"], true);
    expect(panels.open).toEqual(["chat"]);
    expect(togglePanel(panels, "chat", true).open).toEqual([]);
  });

  it("shows the last opened panel when the window becomes as narrow as a phone", () => {
    const panels = openPanels(["board", "chat"], false);
    expect(getVisiblePanels(panels, true)).toEqual(["chat"]);
    expect(togglePanel(panels, "chat", true).open).toEqual([]);
    expect(togglePanel(panels, "board", true).open).toEqual(["board"]);
  });

  it("gives the large place to a panel when there is no video", () => {
    const chat = togglePanel(PANELS_WITHOUT_VIDEO, "board", false);
    const withoutVideo = { isPhone: false, hasVideo: false };
    expect(getMainPanel(PANELS_WITHOUT_VIDEO, withoutVideo)).toBe("board");
    expect(getMainPanel(chat, withoutVideo)).toBe("chat");
    expect(getMainPanel(chat, { ...withoutVideo, hasVideo: true })).toBeNull();
    expect(getMainPanel(CLOSED_PANELS, withoutVideo)).toBeNull();
  });

  it("starts with the board alone on a phone when there is no video", () => {
    expect(getVisiblePanels(PANELS_WITHOUT_VIDEO, true)).toEqual(["board"]);
    expect(getMainPanel(PANELS_WITHOUT_VIDEO, { isPhone: true, hasVideo: false })).toBeNull();
  });

  it("opens a shown panel enlarged, next to the open ones, and never closes it", () => {
    const shown = showPanel(openPanels(["chat"], false), "shown", false);
    expect(shown).toEqual({ open: ["chat", "shown"], enlarged: "shown" });
    expect(showPanel(toggleSize(shown, "shown"), "shown", false)).toEqual(shown);
    expect(getVisiblePanels(showPanel(openPanels(["chat"], true), "shown", true), true)).toEqual(["shown"]);
  });

  it("keeps one panel enlarged until it is made smaller or closed", () => {
    const board = toggleSize(openPanels(["board", "chat"], false), "board");
    expect(board.enlarged).toBe("board");
    expect(togglePanel(board, "chat", false).enlarged).toBe("board");
    expect(toggleSize(board, "chat").enlarged).toBe("chat");
    expect(toggleSize(board, "board").enlarged).toBeNull();
    expect(togglePanel(board, "board", false).enlarged).toBeNull();
  });
});

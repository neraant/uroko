import { createContext } from "react";
import type { CallPanelIdType } from "@/module/call/utils/call-panels";

export const ShowPanelContext = createContext<(id: CallPanelIdType) => void>(() => {});

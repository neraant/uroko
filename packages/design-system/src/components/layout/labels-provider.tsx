"use client";

import { createContext, type PropsWithChildren, useContext, useMemo } from "react";

export type LocaleType = "en" | "ru";

const DEFAULT_LABELS = {
  addItem: "Add item",
  addYourOwn: "Add your own",
  chooseDate: "Choose a date",
  chooseTime: "Choose a time",
  clear: "Clear",
  close: "Close",
  closeToast: "Close notification",
  dismiss: "Dismiss",
  hidePassword: "Hide password",
  loading: "Loading",
  mainNavigation: "Main",
  moreOptions: "More options",
  morePeople: "{count} more",
  noMatches: "Nothing found",
  noMoreOptions: "No more options",
  openList: "Open list",
  removeItem: "Remove {name}",
  selectFromList: "Select from list",
  showPassword: "Show password",
  sidebar: "Sidebar",
  theme: "Theme",
  themeDark: "Dark",
  themeLight: "Light",
  themeSystem: "System",
  toggleSidebar: "Toggle sidebar",
};

export type LabelsType = typeof DEFAULT_LABELS;

type LabelsContextType = { locale: LocaleType; labels: LabelsType };

const LabelsContext = createContext<LabelsContextType>({ locale: "en", labels: DEFAULT_LABELS });

type LabelsProviderProps = PropsWithChildren<LabelsContextType>;

export function LabelsProvider({ locale, labels, children }: LabelsProviderProps) {
  const value = useMemo(() => ({ locale, labels }), [locale, labels]);
  return <LabelsContext.Provider value={value}>{children}</LabelsContext.Provider>;
}

export function useLabels() {
  return useContext(LabelsContext);
}

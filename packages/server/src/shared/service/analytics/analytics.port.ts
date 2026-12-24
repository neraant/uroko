export type AnalyticsEventType =
  | { name: "get_started_clicked"; distinctId: string; locale: "en" | "ru" }
  | { name: "sign_up_completed"; distinctId: string; method: "password" | "google" };

export type AnalyticsPortType = {
  track: (event: AnalyticsEventType) => Promise<void>;
};

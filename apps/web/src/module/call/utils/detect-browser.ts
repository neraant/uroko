export type BrowserType = "chrome" | "edge" | "firefox" | "safari" | "safariIos" | "iosApp" | "other";

export function detectBrowser({ userAgent, maxTouchPoints }: Navigator): BrowserType {
  if (/CriOS|FxiOS|EdgiOS/.test(userAgent)) {
    return "iosApp";
  }
  if (userAgent.includes("Edg")) {
    return "edge";
  }
  if (userAgent.includes("Firefox/")) {
    return "firefox";
  }
  if (userAgent.includes("Chrome/")) {
    return "chrome";
  }
  if (userAgent.includes("Safari/")) {
    // An iPad introduces itself as a Mac, but a Mac has no touch screen.
    return maxTouchPoints > 1 ? "safariIos" : "safari";
  }
  return "other";
}

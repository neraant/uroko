export const SWEEP_KIND = "sweep";

export const SWEEP_INTERVAL_MS = 30 * 60_000;
export const MAX_ATTEMPTS = 8;
export const MAX_FAILURE_REPORTS = 4;
export const FAILURE_REPORT_DELAY_MS = 10 * 60_000;

const FIRST_RETRY_DELAY_MS = 30_000;
const RETRY_DELAY_FACTOR = 4;
const MINUTE_MS = 60_000;

export const addMs = (date: Date, ms: number): Date => new Date(date.getTime() + ms);

export function getRetryDelayMs(failedAttempts: number): number {
  return FIRST_RETRY_DELAY_MS * RETRY_DELAY_FACTOR ** (failedAttempts - 1);
}

export function toWakeUpMinute(due: Date, now: Date): Date {
  const moment = Math.max(due.getTime(), now.getTime() + 1);
  return new Date(Math.ceil(moment / MINUTE_MS) * MINUTE_MS);
}

// Messages may quote personal data or a link with a token, so only names and codes are saved.
export function describeError(err: unknown): string {
  if (!(err instanceof Error)) {
    return "Unknown error";
  }
  const { status, code } = err as Error & { status?: unknown; code?: unknown };
  const parts = [err.name, status, code].filter((part) => typeof part === "string" || typeof part === "number");
  return [parts.join(" "), ...(err.cause instanceof Error ? [describeError(err.cause)] : [])].join(": ");
}

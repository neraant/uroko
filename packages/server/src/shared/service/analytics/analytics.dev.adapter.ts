import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { AnalyticsPortType } from "#src/shared/service/analytics/analytics.port";

export function createDevAnalytics(dataDir: string): AnalyticsPortType {
  return {
    track: async (event) => {
      await mkdir(dataDir, { recursive: true });
      const line = JSON.stringify({ at: new Date().toISOString(), ...event });
      await appendFile(join(dataDir, "analytics.jsonl"), `${line}\n`);
    },
  };
}

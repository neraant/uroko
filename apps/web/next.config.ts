import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const monorepoRoot = fileURLToPath(new URL("../..", import.meta.url));
const envFile = `${monorepoRoot}.env.local`;

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const e2eConfig: NextConfig = {
  distDir: ".next/cache/e2e",
  typescript: { tsconfigPath: "tsconfig.e2e.json" },
};

const nextConfig: NextConfig = {
  ...(process.env.E2E_DEV_SERVER ? e2eConfig : {}),
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    root: monorepoRoot,
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;

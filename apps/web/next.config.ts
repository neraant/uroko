import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const monorepoRoot = fileURLToPath(new URL("../..", import.meta.url));
const envFile = `${monorepoRoot}.env.local`;

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const e2eConfig: NextConfig = {
  distDir: ".next/cache/e2e",
  typescript: { tsconfigPath: "tsconfig.e2e.json" },
};

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self)" },
  ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }] : []),
];

const frameHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
];

const exceptRoutesWithOwnFrameHeaders = "/((?!api/dev-storage/).*)";

const nextConfig: NextConfig = {
  ...(process.env.E2E_DEV_SERVER ? e2eConfig : {}),
  headers: () => [
    { source: "/:path*", headers: securityHeaders },
    { source: exceptRoutesWithOwnFrameHeaders, headers: frameHeaders },
  ],
  redirects: () => [
    { source: "/students/:id", destination: "/students/:id/lessons", permanent: false },
    { source: "/settings", destination: "/settings/profile", permanent: false },
  ],
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    root: monorepoRoot,
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/app/_server/i18n.request.ts");

export default withNextIntl(nextConfig);

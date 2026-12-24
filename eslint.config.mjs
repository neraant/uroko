import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";
import { boundariesConfig } from "./eslint/boundaries.mjs";
import { conventionsConfig } from "./eslint/conventions.mjs";
import { typescriptConfig } from "./eslint/typescript.mjs";

const react = nextVitals.map((config) => ({
  ...config,
  ...(config.ignores && !config.rules
    ? {}
    : { files: ["apps/web/**/*.{ts,tsx}", "packages/design-system/**/*.{ts,tsx}"] }),
}));

export default defineConfig([
  globalIgnores(["**/.next/**", "**/next-env.d.ts", "**/test-results/**", "**/playwright-report/**", ".claude/**"]),
  // Agents must fix the cause: eslint-disable comments have no effect. Change a rule here if it is wrong.
  { linterOptions: { noInlineConfig: true } },
  ...react,
  { settings: { react: { version: "19" } }, rules: { "@next/next/no-html-link-for-pages": "off" } },
  ...typescriptConfig,
  ...conventionsConfig,
  ...boundariesConfig,
  prettier,
]);

import boundaries from "eslint-plugin-boundaries";

const el = (type) => ({ element: { type } });
const own = (type) => ({ element: { type, captured: { module: "{{from.element.captured.module}}" } } });
const allow = (from, ...to) => ({ from: el(from), allow: { to } });
const folder = (type, pattern) => ({ type, pattern, partialMatch: false });
const moduleFolder = (type, pattern) => ({ ...folder(type, pattern), capture: ["module"] });

const FRAMEWORKS = ["drizzle-orm", "drizzle-orm/*", "pg", "next", "next/*", "better-auth", "better-auth/*", "@orpc/*"];

export const boundariesConfig = [
  {
    files: ["apps/*/src/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts"],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          noWarnOnMultipleProjects: true,
          project: ["apps/*/tsconfig.json", "packages/*/tsconfig.json"],
        },
      },
      "boundaries/include": ["apps/*/src/**/*", "packages/*/src/**/*"],
      "boundaries/elements": [
        folder("contract", "packages/contract/src"),
        folder("database", "packages/database/src"),
        folder("design-system", "packages/design-system/src"),

        moduleFolder("server-domain", "packages/server/src/module/*/domain"),
        moduleFolder("server-application", "packages/server/src/module/*/application"),
        moduleFolder("server-infrastructure", "packages/server/src/module/*/infrastructure"),
        moduleFolder("server-transport", "packages/server/src/module/*/transport"),
        moduleFolder("server-api", "packages/server/src/module/*"),
        folder("server-shared", "packages/server/src/shared"),
        folder("server-app", "packages/server/src/app"),

        folder("web-app", "apps/web/src/app"),
        moduleFolder("web-module", "apps/web/src/module/*"),
        folder("web-shared", "apps/web/src/shared"),
        folder("web-proxy", "apps/web/src"),
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          checkAllOrigins: true,
          default: "disallow",
          message:
            "{{from.element.types}} must not import {{to.element.types}}. Allowed imports: eslint/boundaries.mjs.",
          policies: [
            { allow: { to: { module: { origin: ["external", "core"] } } } },

            allow("contract", el("contract")),
            allow("database", el("database")),
            allow("design-system", el("design-system")),

            allow("server-domain", own("server-domain"), el("server-shared"), el("contract")),
            allow(
              "server-application",
              own("server-domain"),
              own("server-application"),
              el("server-shared"),
              el("contract"),
            ),
            allow(
              "server-infrastructure",
              own("server-domain"),
              own("server-application"),
              own("server-infrastructure"),
              own("server-api"),
              el("server-shared"),
              el("database"),
              el("contract"),
            ),
            allow(
              "server-transport",
              own("server-application"),
              own("server-transport"),
              el("server-shared"),
              el("contract"),
            ),
            // Modules talk to each other only through <feature>.api.ts.
            allow(
              "server-api",
              own("server-domain"),
              own("server-application"),
              own("server-infrastructure"),
              own("server-transport"),
              el("server-api"),
              el("server-shared"),
              el("database"),
              el("contract"),
            ),
            allow("server-shared", el("server-shared"), el("contract")),
            allow(
              "server-app",
              el("server-app"),
              el("server-api"),
              el("server-shared"),
              el("database"),
              el("contract"),
            ),

            allow(
              "web-app",
              el("web-app"),
              el("web-module"),
              el("web-shared"),
              el("design-system"),
              el("contract"),
              el("server-app"),
            ),
            allow("web-module", own("web-module"), el("web-shared"), el("design-system"), el("contract")),
            allow("web-shared", el("web-shared"), el("design-system"), el("contract")),
            allow("web-proxy", el("web-shared")),

            {
              from: [el("server-domain"), el("server-application")],
              disallow: { to: { module: { origin: "external", source: FRAMEWORKS } } },
              message: "Domain and application stay framework-free. Move this to infrastructure or transport.",
            },
          ],
        },
      ],
    },
  },
];

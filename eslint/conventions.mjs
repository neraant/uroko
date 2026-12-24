import checkFile from "eslint-plugin-check-file";

const SOURCE = ["apps/*/src/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"];

export const conventionsConfig = [
  {
    files: SOURCE,
    plugins: { "check-file": checkFile },
    rules: {
      "no-console": "error",
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["./*", "../*"], message: "Use `#src/*` in packages or `@/*` in apps/web." }] },
      ],
      "no-restricted-syntax": [
        "error",
        { selector: "TSEnumDeclaration", message: "Use an `as const` object and a `<Name>Type` union." },
        {
          selector: "ExportAllDeclaration, ExportNamedDeclaration[source]",
          message: "No barrels. Import from the source file.",
        },
      ],
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "typeAlias",
          format: ["PascalCase"],
          custom: { regex: "(Type|Props)$", match: true },
        },
      ],
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.{ts,tsx}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  {
    files: ["**/*.d.ts"],
    rules: { "@typescript-eslint/consistent-type-definitions": "off" },
  },
  {
    files: ["**/*.{test,spec}.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.name=/^(it|test|describe)$/][property.name=/^(skip|skipIf|only|todo|fixme)$/]",
          message: "A skipped test proves nothing. Fix it or delete it.",
        },
      ],
      "no-restricted-properties": [
        "error",
        { object: "vi", property: "mock", message: "Do not mock modules. Use the real database or a fake port." },
        { object: "vi", property: "doMock", message: "Do not mock modules. Use the real database or a fake port." },
      ],
    },
  },
];

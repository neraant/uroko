import { expect, test } from "vitest";
import { formatBytes } from "@/shared/format/bytes.format";

const normalizeSpaces = (text: string) => text.replaceAll(/\s/g, " ");

test.each([
  [0, "en", "0 bytes"],
  [999, "en", "999 bytes"],
  [1000, "en", "1 kB"],
  [999_999, "en", "1 MB"],
  [52_428_800, "en", "52.4 MB"],
  [3_250_000_000, "ru", "3,3 ГБ"],
] as const)("%i bytes in %s is %s", (bytes, locale, text) => {
  expect(normalizeSpaces(formatBytes(bytes, locale))).toBe(text);
});

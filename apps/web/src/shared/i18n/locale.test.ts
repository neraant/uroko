import { expect, test } from "vitest";
import { detectLocale } from "@workspace/contract/shared/locale.detect";

test.each([
  ["ru-RU,ru;q=0.9,en;q=0.8", "ru"],
  ["en;q=0.5, ru;q=0.7", "ru"],
  ["de-DE, ru;q=0.4, en;q=0.6", "en"],
  ["ru;q=0, en;q=0.1", "en"],
  ["de", "en"],
  ["*", "en"],
  [null, "en"],
])("the browser languages %s select %s", (header, locale) => {
  expect(detectLocale(header)).toBe(locale);
});

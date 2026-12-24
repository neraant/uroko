import { getContrastRows } from "@workspace/design-system/styles/contrast";
import { expect, it } from "vitest";

it.each(getContrastRows())("$theme: $pair", ({ ratio, minimum }) => {
  expect(ratio).toBeGreaterThanOrEqual(minimum);
});

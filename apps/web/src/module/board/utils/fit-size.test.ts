import { describe, expect, it } from "vitest";
import { fitSize } from "@/module/board/utils/fit-size";

describe("fitting an image into the visible part of a board", () => {
  it("shrinks a large image by its longer side and keeps the proportions", () => {
    expect(fitSize({ width: 3000, height: 1500 }, { width: 600, height: 600 })).toEqual({ width: 600, height: 300 });
    expect(fitSize({ width: 1500, height: 3000 }, { width: 600, height: 600 })).toEqual({ width: 300, height: 600 });
  });

  it("does not enlarge a small image", () => {
    expect(fitSize({ width: 40, height: 20 }, { width: 600, height: 600 })).toEqual({ width: 40, height: 20 });
  });
});

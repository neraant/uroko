import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BoardImageLoader, type LoadedImageType } from "@/module/board/utils/board-image-loader";

describe("BoardImageLoader", () => {
  let load: ReturnType<typeof vi.fn<(id: string) => Promise<LoadedImageType<string>>>>;
  let shown: string[];
  let loader: BoardImageLoader<string>;

  beforeEach(() => {
    vi.useFakeTimers();
    load = vi.fn((id: string) => Promise.resolve({ status: "loaded", image: id }));
    shown = [];
    loader = new BoardImageLoader(load, (image) => shown.push(image));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads an image once, however often it is asked for", async () => {
    loader.request(["a"]);
    loader.request(["a", "b"]);
    await vi.advanceTimersByTimeAsync(0);
    loader.request(["a", "b"]);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(shown).toEqual(["a", "b"]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shows the image when the connection is back", async () => {
    load.mockRejectedValueOnce(new Error("no connection")).mockRejectedValueOnce(new Error("no connection"));
    loader.request(["a"]);
    await vi.advanceTimersByTimeAsync(10_000);

    expect(shown).toEqual(["a"]);
  });

  it("does not ask again for an image that is gone, or after the board is closed", async () => {
    load.mockResolvedValueOnce({ status: "unavailable" }).mockRejectedValueOnce(new Error("no connection"));
    loader.request(["gone", "late"]);
    await vi.advanceTimersByTimeAsync(0);
    loader.close();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(shown).toEqual([]);
    expect(load).toHaveBeenCalledTimes(2);
  });
});

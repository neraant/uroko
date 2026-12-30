const FIRST_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;

export type LoadedImageType<TImage> = { status: "loaded"; image: TImage } | { status: "unavailable" };

export class BoardImageLoader<TImage> {
  private readonly requested = new Set<string>();
  private isClosed = false;

  constructor(
    private readonly load: (id: string) => Promise<LoadedImageType<TImage>>,
    private readonly show: (image: TImage) => void,
  ) {}

  request(ids: string[]): void {
    for (const id of ids) {
      if (!this.requested.has(id)) {
        this.requested.add(id);
        void this.loadUntilDone(id);
      }
    }
  }

  close(): void {
    this.isClosed = true;
  }

  private async loadUntilDone(id: string): Promise<void> {
    for (let delay = FIRST_RETRY_MS; !this.isClosed; delay = Math.min(delay * 2, MAX_RETRY_MS)) {
      try {
        const result = await this.load(id);
        if (result.status === "loaded" && !this.isClosed) {
          this.show(result.image);
        }
        return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
}

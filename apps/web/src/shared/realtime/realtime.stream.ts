import {
  type ChannelType,
  REALTIME_CHANNEL_PARAM,
  REALTIME_HEARTBEAT_MS,
  REALTIME_PATH,
  realtimeMessageSchema,
  type RealtimeMessageType,
} from "@workspace/contract/shared/realtime.schema";

const REFUSED_STATUSES = [400, 401, 403, 404];
const SILENCE_LIMIT_MS = 2.5 * REALTIME_HEARTBEAT_MS;

export type StreamEndType = "lost" | "refused";

type StreamRequestType = {
  channels: ChannelType[];
  onMessage: (message: RealtimeMessageType) => void;
  onEnd: (reason: StreamEndType) => void;
};

export type OpenStreamType = (request: StreamRequestType) => { close: () => void };

export const openRealtimeStream: OpenStreamType = ({ channels, onMessage, onEnd }) => {
  const abort = new AbortController();
  let isClosed = false;
  let silence: number | undefined;

  function expectSound(): void {
    window.clearTimeout(silence);
    silence = window.setTimeout(() => abort.abort(), SILENCE_LIMIT_MS);
  }

  async function read(): Promise<StreamEndType> {
    const query = new URLSearchParams(channels.map((channel) => [REALTIME_CHANNEL_PARAM, channel]));
    const response = await fetch(`${REALTIME_PATH}?${query}`, { signal: abort.signal, cache: "no-store" });
    if (!response.ok || !response.body) {
      return REFUSED_STATUSES.includes(response.status) ? "refused" : "lost";
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let unread = "";
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      expectSound();
      const blocks = (unread + part.value).split("\n\n");
      unread = blocks.pop() ?? "";
      for (const message of blocks.flatMap(parseMessage)) {
        if (!isClosed) {
          onMessage(message);
        }
      }
    }
    return "lost";
  }

  expectSound();
  void read()
    .catch((): StreamEndType => "lost")
    .then((reason) => {
      window.clearTimeout(silence);
      abort.abort();
      if (!isClosed) {
        onEnd(reason);
      }
    });

  return {
    close: () => {
      isClosed = true;
      abort.abort();
    },
  };
};

function parseMessage(block: string): RealtimeMessageType[] {
  if (!block.startsWith("data: ")) {
    return [];
  }
  const { data } = realtimeMessageSchema.safeParse(JSON.parse(block.slice("data: ".length)));
  return data ? [data] : [];
}

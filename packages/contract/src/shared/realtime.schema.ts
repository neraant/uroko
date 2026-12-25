import { z } from "zod";

export const REALTIME_PATH = "/api/realtime";
export const REALTIME_CHANNEL_PARAM = "channel";
export const REALTIME_WORKSPACE_PARAM = "workspace";
export const REALTIME_HEARTBEAT_MS = 25_000;

const MAX_CHANNELS = 20;

export const ChannelKind = { User: "user", Chat: "chat", Board: "board", Lesson: "lesson" } as const;
export type ChannelKindType = (typeof ChannelKind)[keyof typeof ChannelKind];

const channelSchema = z.templateLiteral([z.enum(ChannelKind), ":", z.string().regex(/^[\w-]{1,64}$/)]);
export type ChannelType = z.infer<typeof channelSchema>;

export const channelListSchema = z
  .array(channelSchema)
  .min(1)
  .max(MAX_CHANNELS)
  .transform((channels) => [...new Set(channels)]);

const realtimeEventSchema = z.object({ type: z.string(), data: z.json().optional() });
export type RealtimeEventType = z.infer<typeof realtimeEventSchema>;

export const realtimeMessageSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ready") }),
  z.object({ kind: z.literal("event"), channel: channelSchema, event: realtimeEventSchema }),
  z.object({ kind: z.literal("closed"), channels: z.array(channelSchema) }),
]);
export type RealtimeMessageType = z.infer<typeof realtimeMessageSchema>;

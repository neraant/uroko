import { z } from "zod";
import { ChannelKind, type ChannelType } from "#src/shared/realtime.schema";
import { textSchema } from "#src/shared/text.schema";

export const MAX_BOARD_CHANGE_BYTES = 1024 * 1024;

export const boardIdSchema = z.uuid();
// Keeps the parser away from huge requests. The exact limits have their own error codes.
const bytesSchema = z.base64().max(2 * MAX_BOARD_CHANGE_BYTES);

export const createBoardInputSchema = z.object({ name: textSchema.min(1).max(120) });
export type CreateBoardInputType = z.infer<typeof createBoardInputSchema>;

export const getBoardInputSchema = z.object({ id: boardIdSchema });

export const boardDtoSchema = z.object({ id: boardIdSchema, name: z.string(), canDraw: z.boolean() });
export type BoardDtoType = z.infer<typeof boardDtoSchema>;

export const readBoardInputSchema = z.object({ id: boardIdSchema, stateVector: bytesSchema.optional() });

export const boardPartSchema = z.object({ part: bytesSchema, stateVector: bytesSchema });
export type BoardPartType = z.infer<typeof boardPartSchema>;

export const saveBoardChangeInputSchema = z.object({ id: boardIdSchema, change: bytesSchema });

export const getBoardChannel = (id: string): ChannelType => `${ChannelKind.Board}:${id}`;

export const BOARD_CHANGED_EVENT = "board.changed";

export const boardChangedDataSchema = z.object({ change: bytesSchema.nullable() });
export type BoardChangedDataType = z.infer<typeof boardChangedDataSchema>;

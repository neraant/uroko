import { z } from "zod";
import { ChannelKind, type ChannelType } from "#src/shared/realtime.schema";
import { textSchema } from "#src/shared/text.schema";

export const MAX_BOARD_CHANGE_BYTES = 1024 * 1024;
export const MAX_BOARD_IMAGES = 300;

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

const boardPointerSchema = z.object({
  x: z.number(),
  y: z.number(),
  tool: z.enum(["pointer", "laser"]),
  isPressed: z.boolean(),
});
export type BoardPointerType = z.infer<typeof boardPointerSchema>;

export const boardCursorSchema = z.object({
  tabId: z.uuid(),
  pointer: boardPointerSchema.nullable(),
  requestsCursors: z.boolean(),
});
export type BoardCursorType = z.infer<typeof boardCursorSchema>;

export const saveBoardChangeInputSchema = z
  .object({ id: boardIdSchema, change: bytesSchema.optional(), cursor: boardCursorSchema.optional() })
  .refine(({ change, cursor }) => change !== undefined || cursor !== undefined);

export const addBoardImageInputSchema = z.object({ id: boardIdSchema, fileId: z.uuid() });
export type AddBoardImageInputType = z.infer<typeof addBoardImageInputSchema>;

export const getBoardChannel = (id: string): ChannelType => `${ChannelKind.Board}:${id}`;

export const BOARD_CHANGED_EVENT = "board.changed";

const namedBoardCursorSchema = boardCursorSchema.extend({ name: z.string() });
export type NamedBoardCursorType = z.infer<typeof namedBoardCursorSchema>;

export const boardChangedDataSchema = z.object({
  change: bytesSchema.nullish(),
  cursor: namedBoardCursorSchema.optional(),
});
export type BoardChangedDataType = z.infer<typeof boardChangedDataSchema>;

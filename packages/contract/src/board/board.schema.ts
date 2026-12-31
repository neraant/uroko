import { z } from "zod";
import { createPageSchema, paginationInputSchema } from "#src/shared/pagination.schema";
import { ChannelKind, type ChannelType } from "#src/shared/realtime.schema";
import { textSchema } from "#src/shared/text.schema";

export const MAX_BOARD_CHANGE_BYTES = 1024 * 1024;
export const MAX_BOARD_IMAGES = 300;

export const boardIdSchema = z.uuid();
// Keeps the parser away from huge requests. The exact limits have their own error codes.
const bytesSchema = z.base64().max(2 * MAX_BOARD_CHANGE_BYTES);

export const BoardKind = { Board: "board", Template: "template" } as const;
export const boardKindSchema = z.enum(BoardKind);
export type BoardKindType = z.infer<typeof boardKindSchema>;

export const BOARD_NAME_MAX_LENGTH = 120;
export const boardNameSchema = textSchema.min(1).max(BOARD_NAME_MAX_LENGTH);

const lessonToAttachSchema = z.uuid().optional().describe("Also attaches the new board to this lesson");

export const createBoardInputSchema = z.object({ name: boardNameSchema, lessonId: lessonToAttachSchema });
export type CreateBoardInputType = z.infer<typeof createBoardInputSchema>;

export const boardIdInputSchema = z.object({ id: boardIdSchema });
export type BoardIdInputType = z.infer<typeof boardIdInputSchema>;

export const renameBoardInputSchema = boardIdInputSchema.extend({ name: boardNameSchema });
export type RenameBoardInputType = z.infer<typeof renameBoardInputSchema>;

export const copyBoardInputSchema = renameBoardInputSchema.extend({
  kind: boardKindSchema.describe("What the copy becomes, whatever the source is"),
  lessonId: lessonToAttachSchema,
});
export type CopyBoardInputType = z.infer<typeof copyBoardInputSchema>;

export const listBoardsInputSchema = paginationInputSchema.extend({ kind: boardKindSchema });
export type ListBoardsInputType = z.infer<typeof listBoardsInputSchema>;

export const boardListItemSchema = z.object({
  id: boardIdSchema,
  kind: boardKindSchema,
  name: z.string(),
  changedAt: z.date(),
  lessonCount: z.int(),
});
export type BoardListItemType = z.infer<typeof boardListItemSchema>;

export const boardPageSchema = createPageSchema(boardListItemSchema);
export type BoardPageType = z.infer<typeof boardPageSchema>;

export const boardDtoSchema = z.object({
  id: boardIdSchema,
  kind: boardKindSchema,
  name: z.string(),
  canDraw: z.boolean(),
  isTutor: z.boolean(),
});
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

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { z } from "zod";

const pointSchema = z.tuple([z.number(), z.number()]);

const commonShape = {
  id: z.string().min(1),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  isDeleted: z.boolean(),
};

const boardElementSchema = z.discriminatedUnion("type", [
  z.looseObject({ ...commonShape, type: z.enum(["rectangle", "diamond", "ellipse", "frame", "embeddable"]) }),
  z.looseObject({ ...commonShape, type: z.enum(["line", "arrow", "freedraw"]), points: z.array(pointSchema) }),
  z.looseObject({ ...commonShape, type: z.literal("text"), text: z.string() }),
]);

export function isBoardElement(value: unknown): value is ExcalidrawElement {
  return boardElementSchema.safeParse(value).success;
}

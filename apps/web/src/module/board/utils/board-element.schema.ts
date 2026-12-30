import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { z } from "zod";

const MAX_POSITION = 1e7;
// Filling a larger shape with hatching takes seconds and blocks the tab.
const MAX_SIZE = 1e5;

const ORDER_KEY = /^[A-Za-z][0-9A-Za-z]*$/;
const SMALLEST_ORDER_INTEGER = `A${"0".repeat(26)}`;

/** The format of `fractional-indexing`: the first letter sets the length of the integer part. */
function isOrderKey(key: string): boolean {
  if (!ORDER_KEY.test(key) || key === SMALLEST_ORDER_INTEGER) {
    return false;
  }
  const integerLength =
    key >= "a" ? key.charCodeAt(0) - "a".charCodeAt(0) + 2 : "Z".charCodeAt(0) - key.charCodeAt(0) + 2;
  return key.length >= integerLength && !key.slice(integerLength).endsWith("0");
}

const position = z.number().min(-MAX_POSITION).max(MAX_POSITION);
const size = z.number().min(-MAX_SIZE).max(MAX_SIZE);
const point = z.tuple([size, size]);
const id = z.string().min(1).max(100);
const color = z
  .string()
  .max(64)
  .regex(/^[#\w(),.%\s-]*$/);

/** Excalidraw replaces a missing property with its default, so one wrong property does not hide the element. */
function orDefault<TSchema extends z.ZodType>(schema: TSchema) {
  return schema.optional().catch(undefined);
}

const flip = z.literal([1, -1]);
const length = z.number().positive().max(MAX_SIZE);
const offset = z.number().min(0).max(MAX_SIZE);

const common = {
  id,
  x: position,
  y: position,
  width: size,
  height: size,
  isDeleted: z.boolean(),
  angle: orDefault(z.number().min(-100).max(100)),
  seed: orDefault(z.int()),
  index: orDefault(z.string().max(200).refine(isOrderKey)),
  strokeColor: orDefault(color),
  backgroundColor: orDefault(color),
  fillStyle: orDefault(z.enum(["hachure", "cross-hatch", "solid", "zigzag"])),
  strokeWidth: orDefault(z.number().min(0.5).max(100)),
  strokeStyle: orDefault(z.enum(["solid", "dashed", "dotted"])),
  roughness: orDefault(z.number().min(0).max(10)),
  opacity: orDefault(z.number().min(0).max(100)),
  roundness: orDefault(z.object({ type: z.literal([1, 2, 3]), value: size.optional() }).nullable()),
  groupIds: orDefault(z.array(id)),
  frameId: orDefault(id.nullable()),
  boundElements: orDefault(z.array(z.object({ id, type: z.enum(["arrow", "text"]) })).nullable()),
  link: orDefault(z.string().max(2048).nullable()),
  locked: orDefault(z.boolean()),
};

const binding = orDefault(
  z.object({ elementId: id, focus: size, gap: size, fixedPoint: point.nullable().optional() }).nullable(),
);

const arrowhead = orDefault(
  z
    .enum([
      "arrow",
      "bar",
      "dot",
      "circle",
      "circle_outline",
      "triangle",
      "triangle_outline",
      "diamond",
      "diamond_outline",
      "crowfoot_one",
      "crowfoot_many",
      "crowfoot_one_or_many",
    ])
    .nullable(),
);

const linear = {
  ...common,
  points: z.array(point).min(1),
  startBinding: binding,
  endBinding: binding,
  startArrowhead: arrowhead,
  endArrowhead: arrowhead,
};

const boardElementSchema = z.discriminatedUnion("type", [
  z.object({ ...common, type: z.enum(["rectangle", "diamond", "ellipse", "embeddable"]) }),
  z.object({ ...common, type: z.literal("frame"), name: orDefault(z.string().max(1000).nullable()) }),
  // Without `status`: it tells what one browser has loaded.
  z.object({
    ...common,
    type: z.literal("image"),
    fileId: z.uuid(),
    scale: orDefault(z.tuple([flip, flip])),
    crop: orDefault(
      z
        .object({ x: offset, y: offset, width: length, height: length, naturalWidth: length, naturalHeight: length })
        .nullable(),
    ),
  }),
  z.object({ ...linear, type: z.literal("line") }),
  z.object({
    ...linear,
    type: z.literal("arrow"),
    elbowed: orDefault(z.boolean()),
    fixedSegments: orDefault(z.array(z.object({ start: point, end: point, index: z.int().min(0) })).nullable()),
    startIsSpecial: orDefault(z.boolean().nullable()),
    endIsSpecial: orDefault(z.boolean().nullable()),
  }),
  z.object({
    ...common,
    type: z.literal("freedraw"),
    points: z.array(point).min(1),
    pressures: z.array(z.number().min(0).max(1)).catch([]),
    simulatePressure: z.boolean().catch(true),
  }),
  z.object({
    ...common,
    type: z.literal("text"),
    text: z.string(),
    originalText: orDefault(z.string()),
    fontSize: z.number().min(1).max(10_000),
    fontFamily: z.int().min(1).max(100),
    lineHeight: orDefault(z.number().min(0.5).max(10)),
    textAlign: orDefault(z.enum(["left", "center", "right"])),
    verticalAlign: orDefault(z.enum(["top", "middle", "bottom"])),
    containerId: orDefault(id.nullable()),
    autoResize: orDefault(z.boolean()),
  }),
]);

/** Other people's elements come from their browsers and are not checked by the server. */
export function parseBoardElement(value: unknown): ExcalidrawElement | undefined {
  const { data } = boardElementSchema.safeParse(value);
  if (!data) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(data).filter(([, property]) => property !== undefined),
  ) as unknown as ExcalidrawElement;
}

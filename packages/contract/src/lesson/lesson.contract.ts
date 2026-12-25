import { z } from "zod";
import { findOverlapsInputSchema, overlapDtoSchema } from "#src/lesson/lesson.schema";
import { oc } from "#src/shared/base.contract";

export const lessonContract = {
  findOverlaps: oc
    .route({
      method: "GET",
      path: "/lessons/overlaps",
      summary: "List your lessons and busy time that cross a chosen time",
      tags: ["Lesson"],
    })
    .input(findOverlapsInputSchema)
    .output(z.array(overlapDtoSchema)),
};

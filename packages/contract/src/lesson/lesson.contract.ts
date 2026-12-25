import { z } from "zod";
import {
  busySlotDtoSchema,
  createBusySlotInputSchema,
  deleteBusySlotInputSchema,
  updateBusySlotInputSchema,
} from "#src/lesson/busy-slot.schema";
import { calendarDtoSchema, calendarInputSchema } from "#src/lesson/calendar.schema";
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
  calendar: oc
    .route({ method: "GET", path: "/calendar", summary: "List lessons and busy time in a period", tags: ["Lesson"] })
    .input(calendarInputSchema)
    .output(calendarDtoSchema),
  createBusySlot: oc
    .route({
      method: "POST",
      path: "/busy-slots",
      successStatus: 201,
      summary: "Mark personal busy time",
      tags: ["Lesson"],
    })
    .input(createBusySlotInputSchema)
    .output(busySlotDtoSchema),
  updateBusySlot: oc
    .route({ method: "PUT", path: "/busy-slots/{id}", summary: "Change personal busy time", tags: ["Lesson"] })
    .input(updateBusySlotInputSchema)
    .output(busySlotDtoSchema),
  deleteBusySlot: oc
    .route({ method: "DELETE", path: "/busy-slots/{id}", summary: "Delete personal busy time", tags: ["Lesson"] })
    .input(deleteBusySlotInputSchema)
    .output(z.void()),
};

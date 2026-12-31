import { z } from "zod";
import {
  busySlotDtoSchema,
  createBusySlotInputSchema,
  deleteBusySlotInputSchema,
  updateBusySlotInputSchema,
} from "#src/lesson/busy-slot.schema";
import { calendarDtoSchema, calendarInputSchema } from "#src/lesson/calendar.schema";
import {
  cancelLessonInputSchema,
  changeLessonInputSchema,
  createSeriesInputSchema,
  moveLessonInputSchema,
} from "#src/lesson/lesson-series.schema";
import { lessonMaterialsDtoSchema, saveLessonMaterialsInputSchema } from "#src/lesson/lesson-materials.schema";
import {
  correctLessonStatusInputSchema,
  markAttendanceInputSchema,
  saveLessonSummaryInputSchema,
} from "#src/lesson/lesson-outcome.schema";
import {
  createLessonInputSchema,
  findOverlapsInputSchema,
  lessonDefaultsDtoSchema,
  lessonDtoSchema,
  lessonPageSchema,
  listLessonsInputSchema,
  nextLessonDtoSchema,
  overlapDtoSchema,
  setMeetLinkInputSchema,
} from "#src/lesson/lesson.schema";
import { oc } from "#src/shared/base.contract";

const tags = ["Lesson"];

export const lessonContract = {
  create: oc
    .route({ method: "POST", path: "/lessons", successStatus: 201, summary: "Create a lesson", tags })
    .input(createLessonInputSchema)
    .output(z.object({ id: z.uuid() })),
  createSeries: oc
    .route({ method: "POST", path: "/lessons/series", successStatus: 201, summary: "Create a lesson series", tags })
    .input(createSeriesInputSchema)
    .output(z.object({ id: z.uuid() })),
  change: oc
    .route({ method: "PUT", path: "/lessons/{id}", summary: "Change a lesson or its series", tags })
    .input(changeLessonInputSchema)
    .output(z.void()),
  list: oc
    .route({ method: "GET", path: "/lessons", summary: "List your upcoming or past lessons", tags })
    .input(listLessonsInputSchema)
    .output(lessonPageSchema),
  next: oc
    .route({ method: "GET", path: "/lessons/next", summary: "Read your nearest lesson as a student", tags })
    .output(nextLessonDtoSchema),
  defaults: oc
    .route({ method: "GET", path: "/lessons/defaults", summary: "Read what a new lesson is filled in with", tags })
    .output(lessonDefaultsDtoSchema),
  findOverlaps: oc
    .route({
      method: "GET",
      path: "/lessons/overlaps",
      summary: "List your lessons and busy time that cross a chosen time",
      tags,
    })
    .input(findOverlapsInputSchema)
    .output(z.array(overlapDtoSchema)),
  get: oc
    .route({ method: "GET", path: "/lessons/{id}", summary: "Read a lesson", tags })
    .input(z.object({ id: z.uuid() }))
    .output(lessonDtoSchema),
  materials: oc
    .route({
      method: "GET",
      path: "/lessons/{id}/materials",
      summary: "Read the topic, plan and files of a lesson",
      tags,
    })
    .input(z.object({ id: z.uuid() }))
    .output(lessonMaterialsDtoSchema),
  saveMaterials: oc
    .route({
      method: "PUT",
      path: "/lessons/{id}/materials",
      summary: "Save the topic, plan and files of a lesson",
      tags,
    })
    .input(saveLessonMaterialsInputSchema)
    .output(z.void()),
  move: oc
    .route({ method: "PUT", path: "/lessons/{id}/time", summary: "Change the time of a lesson or its series", tags })
    .input(moveLessonInputSchema)
    .output(z.void()),
  setMeetLink: oc
    .route({ method: "PUT", path: "/lessons/{id}/meet-link", summary: "Hold a lesson by a Google Meet link", tags })
    .input(setMeetLinkInputSchema)
    .output(z.void()),
  cancel: oc
    .route({ method: "POST", path: "/lessons/{id}/cancel", summary: "Cancel a lesson or its series", tags })
    .input(cancelLessonInputSchema)
    .output(z.void()),
  correctStatus: oc
    .route({ method: "PUT", path: "/lessons/{id}/status", summary: "Say whether a past lesson took place", tags })
    .input(correctLessonStatusInputSchema)
    .output(z.void()),
  markAttendance: oc
    .route({
      method: "PUT",
      path: "/lessons/{id}/attendance/{studentId}",
      summary: "Mark whether a student attended a completed lesson",
      tags,
    })
    .input(markAttendanceInputSchema)
    .output(z.void()),
  saveSummary: oc
    .route({ method: "PUT", path: "/lessons/{id}/summary", summary: "Write the summary of a completed lesson", tags })
    .input(saveLessonSummaryInputSchema)
    .output(z.void()),
  calendar: oc
    .route({ method: "GET", path: "/calendar", summary: "List lessons and busy time in a period", tags })
    .input(calendarInputSchema)
    .output(calendarDtoSchema),
  createBusySlot: oc
    .route({
      method: "POST",
      path: "/busy-slots",
      successStatus: 201,
      summary: "Mark personal busy time",
      tags,
    })
    .input(createBusySlotInputSchema)
    .output(busySlotDtoSchema),
  updateBusySlot: oc
    .route({ method: "PUT", path: "/busy-slots/{id}", summary: "Change personal busy time", tags })
    .input(updateBusySlotInputSchema)
    .output(busySlotDtoSchema),
  deleteBusySlot: oc
    .route({ method: "DELETE", path: "/busy-slots/{id}", summary: "Delete personal busy time", tags })
    .input(deleteBusySlotInputSchema)
    .output(z.void()),
};

import { eventIterator } from "@orpc/contract";
import {
  addBoardImageInputSchema,
  boardDtoSchema,
  boardIdInputSchema,
  boardPageSchema,
  boardPartSchema,
  copyBoardInputSchema,
  createBoardInputSchema,
  listBoardsInputSchema,
  readBoardInputSchema,
  renameBoardInputSchema,
  saveBoardChangeInputSchema,
} from "#src/board/board.schema";
import {
  boardDrawingDtoSchema,
  lessonBoardInputSchema,
  lessonBoardsDtoSchema,
  listLessonBoardsInputSchema,
  setBoardDrawingInputSchema,
  setStudentDrawingInputSchema,
  updateLessonBoardInputSchema,
} from "#src/board/lesson-board.schema";
import { oc } from "#src/shared/base.contract";

export const boardContract = {
  list: oc
    .route({ method: "GET", path: "/boards", summary: "List the library, last changed first", tags: ["Board"] })
    .input(listBoardsInputSchema)
    .output(boardPageSchema),
  create: oc
    .route({ method: "POST", path: "/boards", successStatus: 201, summary: "Create a board", tags: ["Board"] })
    .input(createBoardInputSchema)
    .output(boardDtoSchema),
  get: oc
    .route({ method: "GET", path: "/boards/{id}", summary: "Get a board without its content", tags: ["Board"] })
    .input(boardIdInputSchema)
    .output(boardDtoSchema),
  rename: oc
    .route({ method: "PATCH", path: "/boards/{id}", summary: "Rename a board or a template", tags: ["Board"] })
    .input(renameBoardInputSchema),
  copy: oc
    .route({
      method: "POST",
      path: "/boards/{id}/copies",
      successStatus: 201,
      summary: "Copy a board or a template with its images",
      description: "Saves a board as a template and creates a board from a template. The source does not change.",
      tags: ["Board"],
    })
    .input(copyBoardInputSchema)
    .output(boardDtoSchema),
  delete: oc
    .route({ method: "DELETE", path: "/boards/{id}", summary: "Delete a board or a template", tags: ["Board"] })
    .input(boardIdInputSchema),
  read: oc
    .route({
      method: "GET",
      path: "/boards/{id}/content",
      summary: "Stream the content the caller does not have yet",
      description:
        "The parts joined in order are one Yjs update with everything after `stateVector`. Every part carries the state vector of the server.",
      tags: ["Board"],
    })
    .input(readBoardInputSchema)
    .output(eventIterator(boardPartSchema)),
  save: oc
    .route({
      method: "POST",
      path: "/boards/{id}/changes",
      summary: "Save a Yjs update, show the cursor",
      tags: ["Board"],
    })
    .input(saveBoardChangeInputSchema),
  addImage: oc
    .route({
      method: "POST",
      path: "/boards/{id}/images",
      summary: "Attach an uploaded image",
      description: "After this everyone who sees the board can open the file.",
      tags: ["Board"],
    })
    .input(addBoardImageInputSchema),
  listInLesson: oc
    .route({
      method: "GET",
      path: "/lessons/{lessonId}/boards",
      summary: "List the boards of a lesson",
      tags: ["Board"],
    })
    .input(listLessonBoardsInputSchema)
    .output(lessonBoardsDtoSchema),
  attach: oc
    .route({
      method: "PUT",
      path: "/lessons/{lessonId}/boards/{id}",
      summary: "Attach a board to a lesson",
      description: "Students do not see it until it is open to them. A template is attached as a copy, see `copy`.",
      tags: ["Board"],
    })
    .input(lessonBoardInputSchema),
  updateInLesson: oc
    .route({
      method: "PATCH",
      path: "/lessons/{lessonId}/boards/{id}",
      summary: "Open a board to the students of a lesson, allow drawing after it",
      tags: ["Board"],
    })
    .input(updateLessonBoardInputSchema),
  detach: oc
    .route({
      method: "DELETE",
      path: "/lessons/{lessonId}/boards/{id}",
      summary: "Remove a board from a lesson and keep it in the library",
      tags: ["Board"],
    })
    .input(lessonBoardInputSchema),
  getDrawing: oc
    .route({ method: "GET", path: "/boards/{id}/drawing", summary: "Show which students may draw", tags: ["Board"] })
    .input(boardIdInputSchema)
    .output(boardDrawingDtoSchema),
  setDrawing: oc
    .route({
      method: "PUT",
      path: "/boards/{id}/drawing",
      summary: "Turn drawing on or off for everyone",
      description: "Replaces the settings of individual students.",
      tags: ["Board"],
    })
    .input(setBoardDrawingInputSchema),
  setStudentDrawing: oc
    .route({
      method: "PUT",
      path: "/boards/{id}/drawing/{studentId}",
      summary: "Turn drawing on or off for one student",
      tags: ["Board"],
    })
    .input(setStudentDrawingInputSchema),
};

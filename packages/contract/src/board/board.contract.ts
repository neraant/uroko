import { eventIterator } from "@orpc/contract";
import {
  addBoardImageInputSchema,
  boardDtoSchema,
  boardPartSchema,
  createBoardInputSchema,
  getBoardInputSchema,
  readBoardInputSchema,
  saveBoardChangeInputSchema,
} from "#src/board/board.schema";
import { oc } from "#src/shared/base.contract";

export const boardContract = {
  create: oc
    .route({ method: "POST", path: "/boards", successStatus: 201, summary: "Create a board", tags: ["Board"] })
    .input(createBoardInputSchema)
    .output(boardDtoSchema),
  get: oc
    .route({ method: "GET", path: "/boards/{id}", summary: "Get a board without its content", tags: ["Board"] })
    .input(getBoardInputSchema)
    .output(boardDtoSchema),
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
};

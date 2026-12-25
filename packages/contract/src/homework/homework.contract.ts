import {
  createHomeworkInputSchema,
  givenHomeworkDtoSchema,
  givenHomeworkPageSchema,
  homeworkDtoSchema,
  homeworkIdSchema,
  homeworkPageSchema,
  listHomeworkInputSchema,
  updateHomeworkInputSchema,
} from "#src/homework/homework.schema";
import { oc } from "#src/shared/base.contract";
import { paginationInputSchema } from "#src/shared/pagination.schema";

const tags = ["Homework"];

export const homeworkContract = {
  create: oc
    .route({
      method: "POST",
      path: "/homework",
      successStatus: 201,
      summary: "Create homework as a draft or give it at once",
      tags,
    })
    .input(createHomeworkInputSchema)
    .output(homeworkIdSchema),
  list: oc
    .route({ method: "GET", path: "/homework", summary: "List assigned homework, drafts or the library", tags })
    .input(listHomeworkInputSchema)
    .output(homeworkPageSchema),
  get: oc
    .route({ method: "GET", path: "/homework/{id}", summary: "Get homework", tags })
    .input(homeworkIdSchema)
    .output(homeworkDtoSchema),
  update: oc
    .route({ method: "PATCH", path: "/homework/{id}", summary: "Change homework", tags })
    .input(updateHomeworkInputSchema)
    .output(homeworkIdSchema),
  saveToLibrary: oc
    .route({
      method: "POST",
      path: "/homework/{id}/library",
      successStatus: 201,
      summary: "Copy homework to the library",
      tags,
    })
    .input(homeworkIdSchema)
    .output(homeworkIdSchema),
  delete: oc
    .route({ method: "DELETE", path: "/homework/{id}", successStatus: 204, summary: "Delete homework", tags })
    .input(homeworkIdSchema),
  listMine: oc
    .route({ method: "GET", path: "/my-homework", summary: "List the homework given to you", tags })
    .input(paginationInputSchema)
    .output(givenHomeworkPageSchema),
  getMine: oc
    .route({ method: "GET", path: "/my-homework/{id}", summary: "Get homework given to you", tags })
    .input(homeworkIdSchema)
    .output(givenHomeworkDtoSchema),
};

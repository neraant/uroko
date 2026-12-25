import {
  createHomeworkInputSchema,
  homeworkDtoSchema,
  homeworkIdInputSchema,
  homeworkPageSchema,
  listHomeworkInputSchema,
  updateHomeworkInputSchema,
} from "#src/homework/homework.schema";
import { oc } from "#src/shared/base.contract";

const tags = ["Homework"];

export const homeworkContract = {
  create: oc
    .route({ method: "POST", path: "/homework", successStatus: 201, summary: "Create a homework draft", tags })
    .input(createHomeworkInputSchema)
    .output(homeworkDtoSchema),
  list: oc
    .route({ method: "GET", path: "/homework", summary: "List assigned homework, drafts or the library", tags })
    .input(listHomeworkInputSchema)
    .output(homeworkPageSchema),
  get: oc
    .route({ method: "GET", path: "/homework/{id}", summary: "Get homework", tags })
    .input(homeworkIdInputSchema)
    .output(homeworkDtoSchema),
  update: oc
    .route({ method: "PATCH", path: "/homework/{id}", summary: "Change homework", tags })
    .input(updateHomeworkInputSchema)
    .output(homeworkDtoSchema),
  saveToLibrary: oc
    .route({
      method: "POST",
      path: "/homework/{id}/library",
      successStatus: 201,
      summary: "Copy homework to the library",
      tags,
    })
    .input(homeworkIdInputSchema)
    .output(homeworkDtoSchema),
  delete: oc
    .route({ method: "DELETE", path: "/homework/{id}", successStatus: 204, summary: "Delete homework", tags })
    .input(homeworkIdInputSchema),
};

import {
  createHomeworkInputSchema,
  givenHomeworkDtoSchema,
  givenHomeworkPageSchema,
  homeworkDtoSchema,
  homeworkIdSchema,
  homeworkPageSchema,
  homeworkWorkIdSchema,
  listHomeworkInputSchema,
  listMyHomeworkInputSchema,
  reviewedWorkDtoSchema,
  reviewQueuePageSchema,
  saveReviewInputSchema,
  unfinishedHomeworkPageSchema,
  updateHomeworkInputSchema,
  workContentInputSchema,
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
    .input(listMyHomeworkInputSchema)
    .output(givenHomeworkPageSchema),
  listUnfinished: oc
    .route({
      method: "GET",
      path: "/my-homework/unfinished",
      summary: "List the homework you still have to submit, nearest due date first",
      tags,
    })
    .input(paginationInputSchema)
    .output(unfinishedHomeworkPageSchema),
  getMine: oc
    .route({ method: "GET", path: "/my-homework/{id}", summary: "Get homework given to you", tags })
    .input(homeworkIdSchema)
    .output(givenHomeworkDtoSchema),
  saveDraft: oc
    .route({
      method: "PUT",
      path: "/my-homework/{id}/draft",
      successStatus: 204,
      summary: "Save an answer without submitting it",
      tags,
    })
    .input(workContentInputSchema),
  submit: oc
    .route({
      method: "POST",
      path: "/my-homework/{id}/submission",
      successStatus: 204,
      summary: "Submit an answer for review",
      tags,
    })
    .input(workContentInputSchema),
  withdraw: oc
    .route({
      method: "DELETE",
      path: "/my-homework/{id}/submission",
      successStatus: 204,
      summary: "Take submitted work back before the review starts",
      tags,
    })
    .input(homeworkIdSchema),
  markSubmitted: oc
    .route({
      method: "POST",
      path: "/homework/{id}/works/{workId}/mark",
      successStatus: 204,
      summary: "Mark work as submitted for a student who can't submit it in Uroko",
      tags,
    })
    .input(homeworkWorkIdSchema),
  undoMark: oc
    .route({
      method: "DELETE",
      path: "/homework/{id}/works/{workId}/mark",
      successStatus: 204,
      summary: "Undo a mark that work is submitted",
      tags,
    })
    .input(homeworkWorkIdSchema),
  listToReview: oc
    .route({ method: "GET", path: "/homework-review", summary: "List submitted work to review, oldest first", tags })
    .input(paginationInputSchema)
    .output(reviewQueuePageSchema),
  getWork: oc
    .route({
      method: "GET",
      path: "/homework/{id}/works/{workId}",
      summary: "Get a student's submitted versions and their reviews",
      tags,
    })
    .input(homeworkWorkIdSchema)
    .output(reviewedWorkDtoSchema),
  startReview: oc
    .route({
      method: "POST",
      path: "/homework/{id}/works/{workId}/review",
      successStatus: 204,
      summary: "Start the review, the student can no longer withdraw the work",
      tags,
    })
    .input(homeworkWorkIdSchema),
  saveReview: oc
    .route({
      method: "PUT",
      path: "/homework/{id}/works/{workId}/review",
      successStatus: 204,
      summary: "Save an unfinished review, or finish it with a verdict",
      tags,
    })
    .input(saveReviewInputSchema),
};

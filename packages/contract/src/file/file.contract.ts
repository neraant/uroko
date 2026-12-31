import {
  completeUploadInputSchema,
  createUploadInputSchema,
  fileDtoSchema,
  getFileInputSchema,
  uploadDtoSchema,
  usedSpaceSchema,
} from "#src/file/file.schema";
import { oc } from "#src/shared/base.contract";

export const fileContract = {
  createUpload: oc
    .route({
      method: "POST",
      path: "/files",
      successStatus: 201,
      summary: "Get a link to upload a file",
      tags: ["File"],
    })
    .input(createUploadInputSchema)
    .output(uploadDtoSchema),
  completeUpload: oc
    .route({ method: "POST", path: "/files/{id}/complete", summary: "Accept an uploaded file", tags: ["File"] })
    .input(completeUploadInputSchema)
    .output(fileDtoSchema),
  get: oc
    .route({ method: "GET", path: "/files/{id}", summary: "Get the name and type of a file", tags: ["File"] })
    .input(getFileInputSchema)
    .output(fileDtoSchema),
  usedSpace: oc
    .route({ method: "GET", path: "/files/used-space", summary: "Get the space taken by files", tags: ["File"] })
    .output(usedSpaceSchema),
};

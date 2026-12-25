import {
  completeUploadInputSchema,
  createUploadInputSchema,
  fileDtoSchema,
  uploadDtoSchema,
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
};

import {
  createExampleInputSchema,
  exampleDtoSchema,
  examplePageSchema,
  renameExampleInputSchema,
} from "#src/example/example.schema";
import { oc } from "#src/shared/base.contract";
import { paginationInputSchema } from "#src/shared/pagination.schema";

export const exampleContract = {
  create: oc
    .route({ method: "POST", path: "/examples", successStatus: 201, summary: "Create an example", tags: ["Example"] })
    .input(createExampleInputSchema)
    .output(exampleDtoSchema),
  list: oc
    .route({ method: "GET", path: "/examples", summary: "List your examples, newest first", tags: ["Example"] })
    .input(paginationInputSchema)
    .output(examplePageSchema),
  rename: oc
    .route({ method: "PATCH", path: "/examples/{id}", summary: "Rename an example", tags: ["Example"] })
    .input(renameExampleInputSchema)
    .output(exampleDtoSchema),
};

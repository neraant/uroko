import { usedSpaceSchema } from "#src/file/file.schema";
import { oc } from "#src/shared/base.contract";

export const fileContract = {
  usedSpace: oc
    .route({ method: "GET", path: "/files/used-space", summary: "Get the space taken by files", tags: ["File"] })
    .output(usedSpaceSchema),
};

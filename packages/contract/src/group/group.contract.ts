import { z } from "zod";
import { groupOptionDtoSchema } from "#src/group/group-option.schema";
import { oc } from "#src/shared/base.contract";

export const groupContract = {
  options: oc
    .route({ method: "GET", path: "/groups/options", summary: "List the groups to choose from", tags: ["Group"] })
    .output(z.array(groupOptionDtoSchema)),
};

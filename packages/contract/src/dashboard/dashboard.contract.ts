import { firstStepsDtoSchema } from "#src/dashboard/dashboard.schema";
import { oc } from "#src/shared/base.contract";

export const dashboardContract = {
  firstSteps: oc
    .route({
      method: "GET",
      path: "/dashboard/first-steps",
      summary: "What a new tutor has set up",
      tags: ["Dashboard"],
    })
    .output(firstStepsDtoSchema),
};

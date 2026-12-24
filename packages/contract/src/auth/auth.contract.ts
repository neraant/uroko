import { oc } from "#src/shared/base.contract";
import { scopeSchema } from "#src/shared/scope.schema";

export const authContract = {
  me: oc
    .route({
      method: "GET",
      path: "/auth/me",
      summary: "Get the signed-in user and the open workspace",
      tags: ["Auth"],
    })
    .output(scopeSchema),
};

import { actorSchema } from "#src/auth/auth.schema";
import { oc } from "#src/shared/base.contract";

export const authContract = {
  me: oc
    .route({ method: "GET", path: "/auth/me", summary: "Get the signed-in user", tags: ["Auth"] })
    .output(actorSchema),
};

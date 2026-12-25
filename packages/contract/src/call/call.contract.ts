import { callConnectionSchema, callDtoSchema, callInputSchema } from "#src/call/call.schema";
import { oc } from "#src/shared/base.contract";

export const callContract = {
  get: oc
    .route({ method: "GET", path: "/lessons/{id}/call", summary: "Tell whether a call can be joined", tags: ["Call"] })
    .input(callInputSchema)
    .output(callDtoSchema),
  join: oc
    .route({ method: "POST", path: "/lessons/{id}/call/join", summary: "Join the call of a lesson", tags: ["Call"] })
    .input(callInputSchema)
    .output(callConnectionSchema),
};

import { z } from "zod";
import {
  callConnectionSchema,
  callDtoSchema,
  callInputSchema,
  callParticipantInputSchema,
  removedParticipantDtoSchema,
  setHandInputSchema,
  showMaterialInputSchema,
} from "#src/call/call.schema";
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
  leave: oc
    .route({
      method: "POST",
      path: "/lessons/{id}/call/leave",
      summary: "Tell that the tutor has left",
      tags: ["Call"],
    })
    .input(callInputSchema)
    .output(z.void()),
  end: oc
    .route({ method: "POST", path: "/lessons/{id}/call/end", summary: "End the call for everyone", tags: ["Call"] })
    .input(callInputSchema)
    .output(z.void()),
  setHand: oc
    .route({ method: "PUT", path: "/lessons/{id}/call/hand", summary: "Raise or lower your own hand", tags: ["Call"] })
    .input(setHandInputSchema)
    .output(z.void()),
  lowerHand: oc
    .route({
      method: "DELETE",
      path: "/lessons/{id}/call/participants/{userId}/hand",
      summary: "Lower the hand of a student in the call",
      tags: ["Call"],
    })
    .input(callParticipantInputSchema)
    .output(z.void()),
  showMaterial: oc
    .route({
      method: "POST",
      path: "/lessons/{id}/call/material",
      summary: "Open a file for everyone in the call",
      tags: ["Call"],
    })
    .input(showMaterialInputSchema)
    .output(z.void()),
  mute: oc
    .route({
      method: "POST",
      path: "/lessons/{id}/call/participants/{userId}/mute",
      summary: "Mute the microphone of a student in the call",
      tags: ["Call"],
    })
    .input(callParticipantInputSchema)
    .output(z.void()),
  listRemoved: oc
    .route({
      method: "GET",
      path: "/lessons/{id}/call/removed",
      summary: "List the students removed from the call",
      tags: ["Call"],
    })
    .input(callInputSchema)
    .output(z.array(removedParticipantDtoSchema)),
  remove: oc
    .route({
      method: "PUT",
      path: "/lessons/{id}/call/removed/{userId}",
      summary: "Remove a student from the call",
      tags: ["Call"],
    })
    .input(callParticipantInputSchema)
    .output(z.void()),
  letBack: oc
    .route({
      method: "DELETE",
      path: "/lessons/{id}/call/removed/{userId}",
      summary: "Let a removed student back into the call",
      tags: ["Call"],
    })
    .input(callParticipantInputSchema)
    .output(z.void()),
};

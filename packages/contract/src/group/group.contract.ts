import { z } from "zod";
import { groupOptionDtoSchema } from "#src/group/group-option.schema";
import {
  createdGroupSchema,
  createGroupInputSchema,
  groupDtoSchema,
  groupIdInputSchema,
  groupMemberInputSchema,
  groupPageSchema,
  removeGroupMemberInputSchema,
  updateGroupInputSchema,
} from "#src/group/group.schema";
import { oc } from "#src/shared/base.contract";
import { paginationInputSchema } from "#src/shared/pagination.schema";

const tags = ["Group"];
const memberPath = "/groups/{id}/members/{studentId}";

export const groupContract = {
  create: oc
    .route({ method: "POST", path: "/groups", successStatus: 201, summary: "Create a group with members", tags })
    .input(createGroupInputSchema)
    .output(createdGroupSchema),
  list: oc
    .route({ method: "GET", path: "/groups", summary: "List your groups, newest first", tags })
    .input(paginationInputSchema)
    .output(groupPageSchema),
  options: oc
    .route({ method: "GET", path: "/groups/options", summary: "List the groups to choose from", tags })
    .output(z.array(groupOptionDtoSchema)),
  get: oc
    .route({ method: "GET", path: "/groups/{id}", summary: "Get a group with its members", tags })
    .input(groupIdInputSchema)
    .output(groupDtoSchema),
  update: oc
    .route({ method: "PUT", path: "/groups/{id}", successStatus: 204, summary: "Change a group", tags })
    .input(updateGroupInputSchema),
  addMember: oc
    .route({ method: "POST", path: memberPath, successStatus: 204, summary: "Add a student to a group", tags })
    .input(groupMemberInputSchema),
  setMemberPrice: oc
    .route({ method: "PUT", path: memberPath, successStatus: 204, summary: "Set a member's personal price", tags })
    .input(groupMemberInputSchema),
  removeMember: oc
    .route({ method: "DELETE", path: memberPath, successStatus: 204, summary: "Remove a member from a group", tags })
    .input(removeGroupMemberInputSchema),
};

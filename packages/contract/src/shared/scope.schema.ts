import { z } from "zod";
import { actorSchema } from "#src/auth/auth.schema";

export const WORKSPACE_HEADER = "x-uroko-workspace";

const workspaceSchema = actorSchema.pick({ userId: true, name: true, role: true });
export type WorkspaceType = z.infer<typeof workspaceSchema>;

export const scopeSchema = z.object({ actor: actorSchema, workspace: workspaceSchema });
export type ScopeType = z.infer<typeof scopeSchema>;

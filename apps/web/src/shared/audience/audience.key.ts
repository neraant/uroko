type AudienceKindType = "student" | "group";

export const toAudienceKey = (kind: AudienceKindType, id: string): string => `${kind}:${id}`;

export function parseAudienceKey(key: string): { studentId: string | null; groupId: string | null } {
  const [kind, id = null] = key.split(":");
  return kind === "group" ? { studentId: null, groupId: id } : { studentId: id, groupId: null };
}

export type ViewerKindType = "image" | "pdf" | "audio";

export function toViewerKind(contentType: string): ViewerKindType | null {
  const type = contentType.toLowerCase();
  if (type.startsWith("image/")) {
    return "image";
  }
  if (type.startsWith("audio/")) {
    return "audio";
  }
  return type.startsWith("application/pdf") ? "pdf" : null;
}

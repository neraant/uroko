import { FileErrorCode, type FileErrorCodeType } from "#src/file/file.error-code";

export const MAX_FILE_SIZE = 50 * 1024 * 1024;

export const FileKind = { Image: "image", Pdf: "pdf", Audio: "audio", Other: "other" } as const;
export type FileKindType = (typeof FileKind)[keyof typeof FileKind];

type SupportedFileType = { contentType: string; kind: FileKindType };

const image = (contentType: string): SupportedFileType => ({ contentType, kind: FileKind.Image });
const audio = (contentType: string): SupportedFileType => ({ contentType, kind: FileKind.Audio });
const other = (contentType: string): SupportedFileType => ({ contentType, kind: FileKind.Other });

const officeXml = (name: string) => other(`application/vnd.openxmlformats-officedocument.${name}`);
const openDocument = (name: string) => other(`application/vnd.oasis.opendocument.${name}`);

const SUPPORTED_FILES = new Map<string, SupportedFileType>([
  ["jpg", image("image/jpeg")],
  ["jpeg", image("image/jpeg")],
  ["png", image("image/png")],
  ["gif", image("image/gif")],
  ["webp", image("image/webp")],
  ["avif", image("image/avif")],
  ["heic", other("image/heic")],
  ["heif", other("image/heif")],

  ["pdf", { contentType: "application/pdf", kind: FileKind.Pdf }],
  ["doc", other("application/msword")],
  ["docx", officeXml("wordprocessingml.document")],
  ["xls", other("application/vnd.ms-excel")],
  ["xlsx", officeXml("spreadsheetml.sheet")],
  ["ppt", other("application/vnd.ms-powerpoint")],
  ["pptx", officeXml("presentationml.presentation")],
  ["odt", openDocument("text")],
  ["ods", openDocument("spreadsheet")],
  ["odp", openDocument("presentation")],
  ["pages", other("application/vnd.apple.pages")],
  ["numbers", other("application/vnd.apple.numbers")],
  ["key", other("application/vnd.apple.keynote")],
  ["rtf", other("application/rtf")],
  ["txt", other("text/plain")],
  ["md", other("text/markdown")],
  ["csv", other("text/csv")],
  ["epub", other("application/epub+zip")],

  ["mp3", audio("audio/mpeg")],
  ["m4a", audio("audio/mp4")],
  ["aac", audio("audio/aac")],
  ["wav", audio("audio/wav")],
  ["ogg", audio("audio/ogg")],
  ["opus", audio("audio/ogg")],
  ["flac", audio("audio/flac")],
  ["weba", audio("audio/webm")],

  ["mp4", other("video/mp4")],
  ["mov", other("video/quicktime")],
  ["webm", other("video/webm")],

  ["zip", other("application/zip")],
  ["rar", other("application/vnd.rar")],
  ["7z", other("application/x-7z-compressed")],
]);

export const SUPPORTED_EXTENSIONS = [...SUPPORTED_FILES.keys()].map((extension) => `.${extension}`);

export function getFileType(name: string): SupportedFileType | null {
  const extension = /\.([^.]+)$/.exec(name)?.[1] ?? "";
  return SUPPORTED_FILES.get(extension.toLowerCase()) ?? null;
}

export function findFileProblem({ name, size }: { name: string; size: number }): FileErrorCodeType | null {
  if (!getFileType(name)) {
    return FileErrorCode.TypeNotSupported;
  }
  if (size === 0) {
    return FileErrorCode.Empty;
  }
  return size > MAX_FILE_SIZE ? FileErrorCode.TooLarge : null;
}

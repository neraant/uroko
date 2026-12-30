import { FileKind, getFileType } from "@workspace/contract/file/file.type";
import { FileIcon as OtherIcon, FileTextIcon, ImageIcon, MusicIcon } from "lucide-react";

const ICONS = {
  [FileKind.Image]: ImageIcon,
  [FileKind.Pdf]: FileTextIcon,
  [FileKind.Audio]: MusicIcon,
  [FileKind.Other]: OtherIcon,
};

export function FileIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[getFileType(name)?.kind ?? FileKind.Other];
  return <Icon aria-hidden className={className} />;
}

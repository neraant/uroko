"use client";

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { FileKind, type FileKindType, getFileType } from "@workspace/contract/file/file.type";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@workspace/design-system/components/ui/sheet";
import type { PropsWithChildren } from "react";
import { getFileDownloadUrl } from "@/shared/file/file-url";
import { FileView } from "@/shared/file/viewer/file-view";

type LinkedFileType = Pick<FileDtoType, "id" | "name">;

export type ViewableFileType = LinkedFileType & { kind: Exclude<FileKindType, typeof FileKind.Other> };

type FileLinkProps = PropsWithChildren<{
  file: LinkedFileType;
  onOpen?: (file: ViewableFileType) => void;
  autoFocus?: boolean;
  className?: string;
}>;

export function FileLink({ file, onOpen, autoFocus, className, children }: FileLinkProps) {
  const kind = getFileType(file.name)?.kind ?? FileKind.Other;

  if (kind === FileKind.Other) {
    return (
      <a href={getFileDownloadUrl(file.id)} download className={className}>
        {children}
      </a>
    );
  }

  if (onOpen) {
    return (
      <button type="button" autoFocus={autoFocus} className={className} onClick={() => onOpen({ ...file, kind })}>
        {children}
      </button>
    );
  }

  return (
    <Sheet>
      <SheetTrigger className={className}>{children}</SheetTrigger>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-5xl">
        <FileView
          file={file}
          kind={kind}
          title={<SheetTitle className="truncate">{file.name}</SheetTitle>}
          className="[&>header]:pr-14"
        />
      </SheetContent>
    </Sheet>
  );
}

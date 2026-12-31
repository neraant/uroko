"use client";

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { FileKind, type FileKindType, getFileType } from "@workspace/contract/file/file.type";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@workspace/design-system/components/ui/sheet";
import type { PropsWithChildren } from "react";
import { getFileDownloadUrl } from "@/shared/file/file-url";
import { FileView } from "@/shared/file/viewer/file-view";

type LinkedFileType = Pick<FileDtoType, "id" | "name">;

export type ViewableFileType = LinkedFileType & { kind: Exclude<FileKindType, typeof FileKind.Other> };

export function toViewable({ id, name }: LinkedFileType): ViewableFileType | null {
  const kind = getFileType(name)?.kind ?? FileKind.Other;
  return kind === FileKind.Other ? null : { id, name, kind };
}

type FileLinkProps = PropsWithChildren<{
  file: LinkedFileType;
  onOpen?: (file: ViewableFileType) => void;
  autoFocus?: boolean;
  className?: string;
}>;

export function FileLink({ file, onOpen, autoFocus, className, children }: FileLinkProps) {
  const viewable = toViewable(file);

  if (!viewable) {
    return (
      <a href={getFileDownloadUrl(file.id)} download className={className}>
        {children}
      </a>
    );
  }

  if (onOpen) {
    return (
      <button type="button" autoFocus={autoFocus} className={className} onClick={() => onOpen(viewable)}>
        {children}
      </button>
    );
  }

  return (
    <Sheet>
      <SheetTrigger className={className}>{children}</SheetTrigger>
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-5xl">
        <FileView
          file={viewable}
          kind={viewable.kind}
          title={<SheetTitle className="truncate">{file.name}</SheetTitle>}
          className="[&>header]:pr-14"
        />
      </SheetContent>
    </Sheet>
  );
}

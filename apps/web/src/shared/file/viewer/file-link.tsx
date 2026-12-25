"use client";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@workspace/design-system/components/ui/sheet";
import type { PropsWithChildren } from "react";
import { FileView } from "@/shared/file/viewer/file-view";
import type { ViewerFileType } from "@/shared/file/viewer/viewer-file.type";
import { toViewerKind } from "@/shared/file/viewer/viewer-kind";

type FileLinkProps = PropsWithChildren<{ file: ViewerFileType; className?: string }>;

export function FileLink({ file, className, children }: FileLinkProps) {
  const kind = toViewerKind(file.contentType);

  if (!kind) {
    return (
      <a href={file.downloadUrl} download className={className}>
        {children}
      </a>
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

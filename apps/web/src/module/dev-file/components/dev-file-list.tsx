"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { DEV_FILES } from "@/module/dev-file/utils/dev-file.const";
import { FileLink } from "@/shared/file/viewer/file-link";

export function DevFileList() {
  return (
    <Column as="ul" gap="sm" align="start">
      {DEV_FILES.map(({ name, contentType }) => {
        const url = `/api/dev-files/${encodeURIComponent(name)}`;
        return (
          <li key={name}>
            <FileLink
              file={{ name, contentType, url, downloadUrl: `${url}?download` }}
              className={buttonVariants({ variant: "outline" })}
            >
              {name}
            </FileLink>
          </li>
        );
      })}
    </Column>
  );
}

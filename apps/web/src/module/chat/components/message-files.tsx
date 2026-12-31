import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { useTranslations } from "next-intl";
import { use } from "react";
import { OpenFileContext } from "@/module/chat/utils/open-file.context";
import { FileIcon } from "@/shared/file/file-icon";
import { useFormatFileSize } from "@/shared/file/use-format-file-size";
import { FileLink } from "@/shared/file/viewer/file-link";

export function MessageFiles({ files }: { files: FileDtoType[] }) {
  const t = useTranslations("chat.message");
  const openFile = use(OpenFileContext);
  const formatFileSize = useFormatFileSize();

  return (
    <Column as="ul" gap="xs" aria-label={t("files")}>
      {files.map((file) => (
        <Row key={file.id} as="li" gap="sm" wrap={false} className="text-sm">
          <FileIcon name={file.name} className="size-4 shrink-0" />
          <FileLink
            file={file}
            onOpen={openFile}
            className="min-w-0 rounded-sm text-start font-semibold wrap-anywhere underline underline-offset-4 focus-ring"
          >
            {file.name}
          </FileLink>
          <span className="shrink-0 text-xs">{formatFileSize(file.size)}</span>
        </Row>
      ))}
    </Column>
  );
}

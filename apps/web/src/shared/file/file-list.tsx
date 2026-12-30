import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { FileLink } from "@/shared/file/viewer/file-link";

type FileListProps = {
  files: FileDtoType[];
};

export function FileList({ files }: FileListProps) {
  return (
    <Column as="ul" gap="xs">
      {files.map((file) => (
        <li key={file.id}>
          <FileLink
            file={file}
            className="text-left break-all text-primary underline-offset-4 focus-ring hover:underline"
          >
            {file.name}
          </FileLink>
        </li>
      ))}
    </Column>
  );
}

import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { FileLink, type ViewableFileType } from "@/shared/file/viewer/file-link";

type FileListProps = {
  files: FileDtoType[];
  onOpen?: (file: ViewableFileType) => void;
  focusedId?: string;
};

export function FileList({ files, onOpen, focusedId }: FileListProps) {
  return (
    <Column as="ul" gap="xs">
      {files.map((file) => (
        <li key={file.id}>
          <FileLink
            file={file}
            onOpen={onOpen}
            autoFocus={file.id === focusedId}
            className="text-left break-all text-primary underline-offset-4 focus-ring hover:underline"
          >
            {file.name}
          </FileLink>
        </li>
      ))}
    </Column>
  );
}

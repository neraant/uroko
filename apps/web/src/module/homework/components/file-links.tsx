import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { FileLink } from "@/shared/file/viewer/file-link";

type FileLinksProps = {
  files: FileDtoType[];
};

export function FileLinks({ files }: FileLinksProps) {
  return (
    <Column as="ul" gap="xs">
      {files.map((file) => (
        <li key={file.id}>
          <FileLink file={file} className="break-all text-primary underline-offset-4 focus-ring hover:underline">
            {file.name}
          </FileLink>
        </li>
      ))}
    </Column>
  );
}

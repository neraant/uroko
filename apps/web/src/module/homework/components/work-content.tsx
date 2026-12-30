import type { WorkContentDtoType } from "@workspace/contract/homework/homework.schema";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { FileList } from "@/shared/file/file-list";

type WorkContentProps = {
  content: WorkContentDtoType;
};

export function WorkContent({ content: { text, files } }: WorkContentProps) {
  return (
    <>
      {text && <Typography className="break-words whitespace-pre-wrap">{text}</Typography>}
      {files.length > 0 && <FileList files={files} />}
    </>
  );
}

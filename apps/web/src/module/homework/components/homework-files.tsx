import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { useTranslations } from "next-intl";
import { FileLink } from "@/shared/file/viewer/file-link";

type HomeworkFilesProps = {
  files: FileDtoType[];
};

export function HomeworkFiles({ files }: HomeworkFilesProps) {
  const t = useTranslations("homework.card");

  if (files.length === 0) {
    return null;
  }

  return (
    <Card gap="lg">
      <Card.Title as="h2">{t("files")}</Card.Title>
      <Column as="ul" gap="xs">
        {files.map((file) => (
          <li key={file.id}>
            <FileLink file={file} className="break-all text-primary underline-offset-4 focus-ring hover:underline">
              {file.name}
            </FileLink>
          </li>
        ))}
      </Column>
    </Card>
  );
}

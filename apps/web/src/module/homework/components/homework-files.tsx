import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Card } from "@workspace/design-system/components/ui/card";
import { useTranslations } from "next-intl";
import { FileLinks } from "@/module/homework/components/file-links";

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
      <FileLinks files={files} />
    </Card>
  );
}

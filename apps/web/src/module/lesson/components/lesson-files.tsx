"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { use, useState } from "react";
import { browser } from "react-dom";
import { FileList } from "@/shared/file/file-list";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";
import { FileView } from "@/shared/file/viewer/file-view";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonFilesProps = {
  lessonId: string;
};

export function LessonFiles({ lessonId }: LessonFilesProps) {
  use(browser());
  const t = useTranslations("lesson.materials");
  const { data } = useSuspenseQuery(orpc.lesson.materials.queryOptions({ input: { id: lessonId } }));

  const [lastFile, setLastFile] = useState<ViewableFileType>();
  const [isOpen, setIsOpen] = useState(false);

  if (lastFile && isOpen && data.files.some(({ id }) => id === lastFile.id)) {
    return (
      <FileView
        file={lastFile}
        kind={lastFile.kind}
        title={
          <Row gap="sm" wrap={false}>
            <Button
              variant="ghost"
              size="icon-sm"
              autoFocus
              aria-label={t("backToFiles")}
              onClick={() => setIsOpen(false)}
            >
              <ArrowLeftIcon aria-hidden />
            </Button>
            <Typography as="h3" variant="label" className="truncate">
              {lastFile.name}
            </Typography>
          </Row>
        }
        className="-m-4"
      />
    );
  }

  function open(file: ViewableFileType) {
    setLastFile(file);
    setIsOpen(true);
  }

  return data.files.length > 0 ? (
    <FileList files={data.files} onOpen={open} focusedId={lastFile?.id} />
  ) : (
    <Typography variant="text-sm" color="muted">
      {t("noFiles")}
    </Typography>
  );
}

function LessonFilesSkeleton() {
  return <Skeleton className="h-4 w-40" aria-hidden />;
}

LessonFiles.Skeleton = LessonFilesSkeleton;

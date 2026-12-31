"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { type ReactNode, use, useState } from "react";
import { browser } from "react-dom";
import { FileList } from "@/shared/file/file-list";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";
import { FilePreview } from "@/shared/file/viewer/file-preview";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonFilesProps = {
  lessonId: string;
  renderFileActions?: (file: ViewableFileType) => ReactNode;
};

export function LessonFiles({ lessonId, renderFileActions }: LessonFilesProps) {
  use(browser());
  const t = useTranslations("lesson.materials");
  const { data } = useSuspenseQuery(orpc.lesson.materials.queryOptions({ input: { id: lessonId } }));

  const [lastFile, setLastFile] = useState<ViewableFileType>();
  const [isOpen, setIsOpen] = useState(false);

  if (lastFile && isOpen && data.files.some(({ id }) => id === lastFile.id)) {
    return (
      <FilePreview
        file={lastFile}
        backLabel={t("backToFiles")}
        onBack={() => setIsOpen(false)}
        actions={renderFileActions?.(lastFile)}
        className="-m-4 min-h-0 flex-1"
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

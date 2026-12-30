"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { FileList } from "@/shared/file/file-list";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonFilesProps = {
  lessonId: string;
};

export function LessonFiles({ lessonId }: LessonFilesProps) {
  use(browser());
  const t = useTranslations("lesson.materials");
  const { data } = useSuspenseQuery(orpc.lesson.materials.queryOptions({ input: { id: lessonId } }));

  return data.files.length > 0 ? (
    <FileList files={data.files} />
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

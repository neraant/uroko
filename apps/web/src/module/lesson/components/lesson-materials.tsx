"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use, useState } from "react";
import { browser } from "react-dom";
import { LessonMaterialsForm } from "@/module/lesson/components/lesson-materials-form";
import { LessonPlanText } from "@/module/lesson/components/lesson-plan";
import { FileList } from "@/shared/file/file-list";
import { orpc } from "@/shared/orpc/orpc.client";

type LessonMaterialsProps = {
  lessonId: string;
};

export function LessonMaterials({ lessonId }: LessonMaterialsProps) {
  use(browser());
  const t = useTranslations("lesson.materials");
  const { data: materials } = useSuspenseQuery(orpc.lesson.materials.queryOptions({ input: { id: lessonId } }));
  const [mode, setMode] = useState<"initial" | "editing" | "closed">("initial");
  const { isTutor, plan, files } = materials;

  if (mode === "editing") {
    return <LessonMaterialsForm lessonId={lessonId} materials={materials} onClose={() => setMode("closed")} />;
  }

  return (
    <Column gap="lg">
      {!plan && files.length === 0 && (
        <Typography variant="text-sm" color="muted">
          {isTutor ? t("emptyTutor") : t("empty")}
        </Typography>
      )}
      {plan && (
        <Column gap="xs">
          <Typography as="h3" variant="label">
            {t("plan")}
          </Typography>
          <LessonPlanText>{plan}</LessonPlanText>
        </Column>
      )}
      {files.length > 0 && (
        <Column gap="xs">
          <Typography as="h3" variant="label">
            {t("files")}
          </Typography>
          <FileList files={files} />
        </Column>
      )}
      {isTutor && (
        <Button
          variant="outline"
          className="self-start"
          autoFocus={mode === "closed"}
          onClick={() => setMode("editing")}
        >
          {t("edit")}
        </Button>
      )}
    </Column>
  );
}

function LessonMaterialsSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-40" />
    </Column>
  );
}

LessonMaterials.Skeleton = LessonMaterialsSkeleton;

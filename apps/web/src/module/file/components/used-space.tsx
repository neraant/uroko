"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { FileTextIcon, type LucideIcon, VideoIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { useFormatFileSize } from "@/shared/file/use-format-file-size";
import { orpc } from "@/shared/orpc/orpc.client";

export function UsedSpace() {
  use(browser());
  const t = useTranslations("file.usedSpace");
  const formatFileSize = useFormatFileSize();
  const { data: space } = useSuspenseQuery(orpc.file.usedSpace.queryOptions({ staleTime: 0 }));

  return (
    <Column gap="lg">
      <Card padding="lg">
        <Typography variant="text-sm" color="muted">
          {t("total")}
        </Typography>
        <Typography as="p" variant="heading-lg">
          {formatFileSize(space.filesBytes + space.recordingsBytes)}
        </Typography>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <SpacePart icon={FileTextIcon} title={t("files")} hint={t("filesHint")} bytes={space.filesBytes} />
        {space.recordingsBytes > 0 && (
          <SpacePart
            icon={VideoIcon}
            title={t("recordings")}
            hint={t("recordingsHint")}
            bytes={space.recordingsBytes}
          />
        )}
      </div>
    </Column>
  );
}

type SpacePartProps = { icon: LucideIcon; title: string; hint: string; bytes: number };

function SpacePart({ icon: Icon, title, hint, bytes }: SpacePartProps) {
  const formatFileSize = useFormatFileSize();

  return (
    <Card as="section" aria-label={title}>
      <Row gap="sm">
        <Icon aria-hidden className="size-5 text-primary" />
        <Typography as="h2" variant="label">
          {title}
        </Typography>
      </Row>
      <Typography as="p" variant="heading-sm">
        {formatFileSize(bytes)}
      </Typography>
      <Typography variant="text-sm" color="muted">
        {hint}
      </Typography>
    </Card>
  );
}

function UsedSpaceSkeleton() {
  return (
    <Column gap="lg" aria-hidden>
      <Skeleton className="h-32" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-36" />
      </div>
    </Column>
  );
}

UsedSpace.Skeleton = UsedSpaceSkeleton;

import { useSuspenseQuery } from "@tanstack/react-query";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { FileLink, toViewable } from "@/shared/file/viewer/file-link";
import { FileView } from "@/shared/file/viewer/file-view";
import { orpc } from "@/shared/orpc/orpc.client";

export function ShownMaterial({ fileId }: { fileId: string }) {
  const { data } = useSuspenseQuery(orpc.file.get.queryOptions({ input: { id: fileId } }));
  const file = toViewable(data);

  return file ? (
    <FileView
      file={file}
      kind={file.kind}
      title={
        <Typography as="h3" variant="label" className="truncate">
          {file.name}
        </Typography>
      }
      className="-m-4"
    />
  ) : (
    <FileLink file={data}>{data.name}</FileLink>
  );
}

function ShownMaterialSkeleton() {
  return <Skeleton className="h-full w-full" aria-hidden />;
}

ShownMaterial.Skeleton = ShownMaterialSkeleton;

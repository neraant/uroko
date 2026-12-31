import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ViewableFileType } from "@/shared/file/viewer/file-link";
import { FileView } from "@/shared/file/viewer/file-view";

type FilePreviewProps = {
  file: ViewableFileType;
  backLabel: string;
  onBack: () => void;
  actions?: ReactNode;
  className?: string;
};

export function FilePreview({ file, backLabel, onBack, actions, className }: FilePreviewProps) {
  return (
    <Column gap="none" className={className}>
      <FileView
        file={file}
        kind={file.kind}
        title={
          <Row gap="sm" wrap={false}>
            <Button variant="ghost" size="icon-sm" autoFocus aria-label={backLabel} onClick={onBack}>
              <ArrowLeftIcon aria-hidden />
            </Button>
            <Typography as="h3" variant="label" className="truncate">
              {file.name}
            </Typography>
          </Row>
        }
      />
      <Row gap="sm" className="shrink-0 border-t border-border p-3 empty:hidden">
        {actions}
      </Row>
    </Column>
  );
}

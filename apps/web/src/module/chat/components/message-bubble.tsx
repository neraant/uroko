import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { cn } from "@workspace/design-system/lib/utils";
import { useFormatter } from "next-intl";
import type { ReactNode } from "react";
import { MessageFiles } from "@/module/chat/components/message-files";
import { MessageText } from "@/module/chat/components/message-text";

type MessageBubbleProps = {
  text: string;
  files: FileDtoType[];
  createdAt: Date;
  isOwn: boolean;
  author?: string;
  status?: ReactNode;
  children?: ReactNode;
};

export function MessageBubble({ text, files, createdAt, isOwn, author, status, children }: MessageBubbleProps) {
  const format = useFormatter();

  return (
    <Column as="li" gap="xs" align={isOwn ? "end" : "start"}>
      <Column
        gap="xs"
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2 md:max-w-lg",
          isOwn ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted text-foreground",
        )}
      >
        {author && <span className="text-xs font-semibold">{author}</span>}
        {files.length > 0 && <MessageFiles files={files} />}
        {text !== "" && <MessageText text={text} />}
        <Row gap="xs" justify="end" wrap={false} className="text-xs">
          <time dateTime={createdAt.toISOString()}>{format.dateTime(createdAt, "time")}</time>
          {status}
        </Row>
      </Column>
      {children}
    </Column>
  );
}

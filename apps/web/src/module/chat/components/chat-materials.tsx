"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import type { MaterialsDtoType } from "@workspace/contract/chat/chat.schema";
import { ChatIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { LinkIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, use } from "react";
import { browser } from "react-dom";
import { useAuthorName } from "@/module/chat/hooks/use-author-name";
import { isChatNotFound } from "@/module/chat/utils/chat.error";
import { materialsQuery } from "@/module/chat/utils/chat.query";
import { OpenFileContext } from "@/module/chat/utils/open-file.context";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { FileIcon } from "@/shared/file/file-icon";
import { useFormatFileSize } from "@/shared/file/use-format-file-size";
import { FileLink } from "@/shared/file/viewer/file-link";

const SKELETON_ROWS = 4;
const LINK_CLASS = "rounded-sm text-start text-sm font-semibold wrap-anywhere focus-ring hover:underline";
const ICON_CLASS = "size-5 shrink-0 text-muted-foreground";

export function ChatMaterials({ chatId }: { chatId: string }) {
  use(browser());
  const t = useTranslations("chat.materials");
  const toErrorMessage = useErrorMessage();
  const list = useSuspenseInfiniteQuery(materialsQuery(chatId));
  const items = list.data.pages.flatMap((page) => page.items);

  if (isChatNotFound(list.error)) {
    throw list.error;
  }
  if (items.length === 0) {
    return (
      <EmptyState illustration={<ChatIllustration />} title={t("empty.title")} description={t("empty.description")} />
    );
  }
  return (
    <Column>
      <Column as="ul" gap="sm" aria-label={t("list")}>
        {items.map((message) => (
          <MessageMaterials key={message.id} message={message} />
        ))}
      </Column>
      {list.isError && <FormError>{toErrorMessage(list.error)}</FormError>}
      {list.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          disabled={list.isFetchingNextPage}
          onClick={() => list.fetchNextPage()}
        >
          {t("showEarlier")}
        </Button>
      )}
    </Column>
  );
}

function MessageMaterials({ message: { files, links, ...message } }: { message: MaterialsDtoType }) {
  const openFile = use(OpenFileContext);
  const formatFileSize = useFormatFileSize();

  return (
    <>
      {files.map((file) => (
        <MaterialRow
          key={file.id}
          icon={<FileIcon name={file.name} className={ICON_CLASS} />}
          size={formatFileSize(file.size)}
          message={message}
        >
          <FileLink file={file} onOpen={openFile} className={LINK_CLASS}>
            {file.name}
          </FileLink>
        </MaterialRow>
      ))}
      {links.map((link) => (
        <MaterialRow key={link} icon={<LinkIcon aria-hidden className={ICON_CLASS} />} message={message}>
          <a href={link} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
            {link}
          </a>
        </MaterialRow>
      ))}
    </>
  );
}

type MaterialRowProps = {
  icon: ReactNode;
  size?: string;
  message: Pick<MaterialsDtoType, "author" | "isOwn" | "createdAt">;
  children: ReactNode;
};

function MaterialRow({ icon, size, message: { author, isOwn, createdAt }, children }: MaterialRowProps) {
  const t = useTranslations("chat.materials");
  const format = useFormatter();
  const toAuthorName = useAuthorName();
  const details = [isOwn ? t("you") : toAuthorName(author), format.dateTime(createdAt, "date"), size];

  return (
    <Card as="li">
      <Row wrap={false}>
        {icon}
        <Column gap="xs" minWidth="0" align="start" className="flex-1">
          {children}
          <Typography as="span" variant="text-sm" color="muted">
            {details.filter(Boolean).join(" · ")}
          </Typography>
        </Column>
      </Row>
    </Card>
  );
}

function ChatMaterialsSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Row wrap={false}>
            <Skeleton className="size-5" />
            <Column gap="sm" className="flex-1">
              <Skeleton className="h-4 w-full max-w-56" />
              <Skeleton className="h-4 w-40" />
            </Column>
          </Row>
        </Card>
      ))}
    </Column>
  );
}

ChatMaterials.Skeleton = ChatMaterialsSkeleton;

"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Row } from "@workspace/design-system/components/layout/row";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { chatQuery } from "@/module/chat/utils/chat.query";
import { routes } from "@/shared/routes.const";

export function ChatTitle({ chatId }: { chatId: string }) {
  use(browser());
  const t = useTranslations("chat.card");
  const { data: chat } = useSuspenseQuery(chatQuery(chatId));

  return (
    <Row gap="sm" wrap={false}>
      <Link href={routes.chats} aria-label={t("back")} className={buttonVariants({ variant: "ghost", size: "icon" })}>
        <ArrowLeftIcon />
      </Link>
      <Typography as="h1" variant="heading-md" truncate>
        {chat.title}
      </Typography>
    </Row>
  );
}

function ChatTitleSkeleton() {
  return <Skeleton className="h-10 w-56 max-w-full" aria-hidden />;
}

ChatTitle.Skeleton = ChatTitleSkeleton;

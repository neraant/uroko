import { UserRole } from "@workspace/contract/auth/auth.schema";
import { CalmTone } from "@workspace/design-system/components/layout/calm-tone";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { pageTitle } from "@/app/_server/page-title";
import { requireRole } from "@/app/_server/require-actor";
import { BoardNav } from "@/module/board/components/board-nav";
import { CreateBoardButton } from "@/module/board/components/create-board-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("board.library");
  return pageTitle(t("title"));
}

export default async function Layout({ children }: PropsWithChildren) {
  await requireRole(UserRole.Tutor);
  const t = await getTranslations("board");

  return (
    <CalmTone>
      <PageContainer title={t("library.title")} actions={<CreateBoardButton label={t("create.open")} />}>
        <BoardNav />
        {children}
      </PageContainer>
    </CalmTone>
  );
}

"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CreateGroupDialog } from "@/module/group/components/create-group-dialog";
import { GroupList } from "@/module/group/components/group-list";

export default function Page() {
  const t = useTranslations("group.list");

  return (
    <PageContainer title={t("title")} actions={<CreateGroupDialog />}>
      <Suspense fallback={<GroupList.Skeleton />}>
        <GroupList />
      </Suspense>
    </PageContainer>
  );
}

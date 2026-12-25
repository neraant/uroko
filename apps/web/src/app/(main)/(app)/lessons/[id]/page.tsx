"use client";

import { PageContainer } from "@workspace/design-system/components/layout/page";
import { useTranslations } from "next-intl";
import { use } from "react";
import { AttendanceSection } from "@/app/(main)/(app)/lessons/[id]/_sections/attendance";
import { BoardsSection } from "@/app/(main)/(app)/lessons/[id]/_sections/boards";
import { CallSection } from "@/app/(main)/(app)/lessons/[id]/_sections/call";
import { HomeworkSection } from "@/app/(main)/(app)/lessons/[id]/_sections/homework";
import { MaterialsSection } from "@/app/(main)/(app)/lessons/[id]/_sections/materials";
import { PaymentSection } from "@/app/(main)/(app)/lessons/[id]/_sections/payment";
import { RecordingsSection } from "@/app/(main)/(app)/lessons/[id]/_sections/recordings";

export default function Page({ params }: PageProps<"/lessons/[id]">) {
  const { id } = use(params);
  const t = useTranslations("lesson.card");

  return (
    <PageContainer title={t("title")}>
      <CallSection lessonId={id} />
      <MaterialsSection lessonId={id} />
      <BoardsSection lessonId={id} />
      <HomeworkSection lessonId={id} />
      <RecordingsSection lessonId={id} />
      <AttendanceSection lessonId={id} />
      <PaymentSection lessonId={id} />
    </PageContainer>
  );
}

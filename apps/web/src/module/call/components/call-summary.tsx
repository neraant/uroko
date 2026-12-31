"use client";

import { CallStatus } from "@workspace/contract/call/call.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { MeetActions } from "@/module/call/components/meet-actions";
import { useCall } from "@/module/call/hooks/use-call";
import { useCallStatusText } from "@/module/call/hooks/use-call-status-text";
import { isJoinable } from "@/module/call/utils/call.query";
import { JoinCallLink } from "@/shared/lesson/join-call-link";
import { routes } from "@/shared/routes.const";

export function CallSummary({ lessonId }: { lessonId: string }) {
  use(browser());
  const t = useTranslations("call.meet");
  const toStatusText = useCallStatusText();
  const { call } = useCall(lessonId);

  return (
    <Row justify="between">
      <Typography>{toStatusText(call)}</Typography>
      {isJoinable(call) && <JoinCallLink lessonId={lessonId} />}
      {call.status === CallStatus.Meet && (
        <Row>
          <Link
            href={`${routes.lessons}/${lessonId}/call`}
            target="_blank"
            className={buttonVariants({ variant: "outline" })}
          >
            {t("openWorkspace")}
          </Link>
          <MeetActions lessonId={lessonId} call={call} />
        </Row>
      )}
    </Row>
  );
}

function CallSummarySkeleton() {
  return <Skeleton className="h-10 w-full" aria-hidden />;
}

CallSummary.Skeleton = CallSummarySkeleton;

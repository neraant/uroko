"use client";

import { Row } from "@workspace/design-system/components/layout/row";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { use } from "react";
import { browser } from "react-dom";
import { useCall } from "@/module/call/hooks/use-call";
import { useCallStatusText } from "@/module/call/hooks/use-call-status-text";
import { isJoinable } from "@/module/call/utils/call.query";
import { JoinCallLink } from "@/shared/lesson/join-call-link";

export function CallSummary({ lessonId }: { lessonId: string }) {
  use(browser());
  const toStatusText = useCallStatusText();
  const { call } = useCall(lessonId);

  return (
    <Row justify="between">
      <Typography>{toStatusText(call)}</Typography>
      {isJoinable(call) && <JoinCallLink lessonId={lessonId} />}
    </Row>
  );
}

function CallSummarySkeleton() {
  return <Skeleton className="h-10 w-full" aria-hidden />;
}

CallSummary.Skeleton = CallSummarySkeleton;

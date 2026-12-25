"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { type CallDtoType, CallStatus } from "@workspace/contract/call/call.schema";
import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { type PropsWithChildren, use, useState } from "react";
import { browser } from "react-dom";
import { CallRoom } from "@/module/call/components/call-room";
import { DeviceTest } from "@/module/call/components/device-test";
import { useCallStatusText } from "@/module/call/hooks/use-call-status-text";
import { callQuery, isJoinable } from "@/module/call/utils/call.query";
import { routes } from "@/shared/routes.const";

type CallScreenProps = PropsWithChildren<{ lessonId: string }>;

export function CallScreen({ lessonId, children }: CallScreenProps) {
  use(browser());
  const { data: call, refetch } = useSuspenseQuery(callQuery(lessonId));
  const [isEntering, setIsEntering] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isInRoom = attempt > 0;

  if (isEntering && call.status === CallStatus.Open) {
    setIsEntering(false);
    setAttempt(1);
  }

  function leave() {
    setIsEntering(false);
    setAttempt(0);
    void refetch();
  }

  if (isInRoom) {
    return (
      <CallRoom key={attempt} lessonId={lessonId} onRejoin={() => setAttempt(attempt + 1)} onLeave={leave}>
        {children}
      </CallRoom>
    );
  }
  if (isEntering && call.status === CallStatus.Waiting) {
    return <WaitingRoom onLeave={leave} />;
  }
  return <Lobby lessonId={lessonId} call={call} onJoin={() => setIsEntering(true)} />;
}

type LobbyProps = { lessonId: string; call: CallDtoType; onJoin: () => void };

function Lobby({ lessonId, call, onJoin }: LobbyProps) {
  const t = useTranslations("call");
  const format = useFormatter();
  const toStatusText = useCallStatusText();
  const backToLesson = (
    <Link href={`${routes.lessons}/${lessonId}`} className={buttonVariants({ variant: "outline" })}>
      {t("backToLesson")}
    </Link>
  );

  if (!isJoinable(call)) {
    return <EmptyState illustration={<ScheduleIllustration />} title={toStatusText(call)} actions={backToLesson} />;
  }

  return (
    <Column gap="xl">
      <Row justify="between">
        <Column gap="xs" minWidth="0">
          {call.topic && <Typography variant="heading-sm">{call.topic}</Typography>}
          <Typography color="muted">
            {t("status.startsAt", { time: format.dateTime(call.startsAt, "dateTime") })}
          </Typography>
          <div role="status">{toStatusText(call)}</div>
        </Column>
        <Row>
          {backToLesson}
          <Button onClick={onJoin} disabled={call.status === CallStatus.Early}>
            {t("join")}
          </Button>
        </Row>
      </Row>
      <DeviceTest />
    </Column>
  );
}

function WaitingRoom({ onLeave }: { onLeave: () => void }) {
  const t = useTranslations("call.waitingRoom");

  return (
    <EmptyState
      role="status"
      illustration={<ScheduleIllustration />}
      title={t("title")}
      description={t("description")}
      actions={
        <Button variant="outline" onClick={onLeave}>
          {t("back")}
        </Button>
      }
    />
  );
}

function CallScreenSkeleton() {
  return <DeviceTest.Skeleton />;
}

CallScreen.Skeleton = CallScreenSkeleton;

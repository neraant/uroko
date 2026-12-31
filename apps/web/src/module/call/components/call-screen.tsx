"use client";

import { type CallDtoType, CallStatus } from "@workspace/contract/call/call.schema";
import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Typography } from "@workspace/design-system/components/ui/typography";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { use, useState } from "react";
import { browser } from "react-dom";
import { CallRoom } from "@/module/call/components/call-room";
import type { CallPanelContentType } from "@/module/call/components/call-workspace";
import { DeviceTest } from "@/module/call/components/device-test";
import { MeetWorkspace } from "@/module/call/components/meet-workspace";
import { useCall } from "@/module/call/hooks/use-call";
import { useCallStatusText } from "@/module/call/hooks/use-call-status-text";
import { useDeviceTest } from "@/module/call/hooks/use-device-test";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import { isJoinable } from "@/module/call/utils/call.query";
import { routes } from "@/shared/routes.const";

type CallScreenProps = { lessonId: string; panels: CallPanelContentType[] };

export function CallScreen({ lessonId, panels }: CallScreenProps) {
  use(browser());
  const { call, refetch } = useCall(lessonId, { keepWhenHidden: true });
  const [devices, setDevices] = useState<CallDevicesType | null>(null);
  const [isInRoom, setIsInRoom] = useState(false);
  const [hasOpenedMeet, setHasOpenedMeet] = useState(false);
  const [endError, setEndError] = useState<Error | null>(null);

  if (endError) {
    throw endError;
  }
  if (devices && !isInRoom && call.status === CallStatus.Open) {
    setIsInRoom(true);
  }

  if (call.status === CallStatus.Meet && !hasOpenedMeet) {
    setHasOpenedMeet(true);
    leave();
  }

  function leave() {
    setDevices(null);
    setIsInRoom(false);
  }

  async function leaveEndedCall() {
    const { error } = await refetch();
    setEndError(error);
    leave();
  }

  if (call.status === CallStatus.Meet || (hasOpenedMeet && call.status === CallStatus.Ended)) {
    return <MeetWorkspace lessonId={lessonId} call={call} panels={panels} />;
  }
  if (devices && isInRoom) {
    return (
      <CallRoom
        lessonId={lessonId}
        devices={devices}
        panels={panels}
        isLessonTutor={call.isTutor}
        closesWithoutTutorAt={call.closesWithoutTutorAt}
        onLeave={() => {
          leave();
          void refetch();
        }}
        onEndedByServer={() => void leaveEndedCall()}
      />
    );
  }
  if (devices && call.status === CallStatus.Waiting) {
    return <WaitingRoom onLeave={leave} />;
  }
  return isJoinable(call) ? (
    <Lobby lessonId={lessonId} call={call} onJoin={setDevices} />
  ) : (
    <ClosedCall lessonId={lessonId} call={call} />
  );
}

function BackToLesson({ lessonId }: { lessonId: string }) {
  const t = useTranslations("call");

  return (
    <Link href={`${routes.lessons}/${lessonId}`} className={buttonVariants({ variant: "outline" })}>
      {t("backToLesson")}
    </Link>
  );
}

function ClosedCall({ lessonId, call }: { lessonId: string; call: CallDtoType }) {
  const toStatusText = useCallStatusText();

  return (
    <EmptyState
      role="status"
      illustration={<ScheduleIllustration />}
      title={toStatusText(call)}
      actions={<BackToLesson lessonId={lessonId} />}
    />
  );
}

type LobbyProps = { lessonId: string; call: CallDtoType; onJoin: (devices: CallDevicesType) => void };

function Lobby({ lessonId, call, onJoin }: LobbyProps) {
  const t = useTranslations("call");
  const format = useFormatter();
  const toStatusText = useCallStatusText();
  const test = useDeviceTest();

  return (
    <Column gap="xl">
      <Row justify="between">
        <Column gap="xs" minWidth="0">
          {call.topic && <Typography variant="heading-sm">{call.topic}</Typography>}
          <Typography color="muted">
            {t("status.startsAt", { time: format.dateTime(call.startsAt, "dateTime") })}
          </Typography>
          <div role="status">{toStatusText(call)}</div>
          {call.closesWithoutTutorAt && (
            <Typography>{t("room.closesAt", { time: format.dateTime(call.closesWithoutTutorAt, "time") })}</Typography>
          )}
        </Column>
        <Row>
          <BackToLesson lessonId={lessonId} />
          <Button onClick={() => onJoin(test.getChosenDevices())} disabled={call.status === CallStatus.Early}>
            {t("join")}
          </Button>
        </Row>
      </Row>
      <DeviceTest test={test} />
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

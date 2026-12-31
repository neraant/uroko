import { UserRole } from "@workspace/contract/auth/auth.schema";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { useFormatter, useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { type PropsWithChildren, Suspense, useEffect, useEffectEvent } from "react";
import { CallControls } from "@/module/call/components/call-controls";
import { CallStage } from "@/module/call/components/call-stage";
import { DeviceProblems } from "@/module/call/components/device-problems";
import { EndCallButton } from "@/module/call/components/end-call-button";
import { HandQueue } from "@/module/call/components/hand-queue";
import { HandToggle } from "@/module/call/components/hand-toggle";
import { RemovedParticipants } from "@/module/call/components/removed-participants";
import { useCallRoom } from "@/module/call/hooks/use-call-room";
import { useEndCall } from "@/module/call/hooks/use-end-call";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type CallRoomProps = PropsWithChildren<{
  lessonId: string;
  devices: CallDevicesType;
  closesWithoutTutorAt: Date | null;
  onLeave: () => void;
  onEndedByServer: () => void;
}>;

export function CallRoom({
  lessonId,
  devices,
  closesWithoutTutorAt,
  onLeave,
  onEndedByServer,
  children,
}: CallRoomProps) {
  const t = useTranslations("call.room");
  const format = useFormatter();
  const toErrorMessage = useErrorMessage();
  const { state, connection } = useCallRoom(lessonId, devices);
  const handleEnd = useEffectEvent(onEndedByServer);
  const { end, isEnding, error: endError } = useEndCall(lessonId);
  const reportLeaving = useMutation(orpc.call.leave.mutationOptions());
  const isEndedByServer = state.status === "endedByServer" && !isEnding;

  useEffect(() => {
    if (isEndedByServer) {
      handleEnd();
    }
  }, [isEndedByServer]);

  if (state.status === "connected") {
    const { participants, problems, isReconnecting, isSoundBlocked, wasMuted } = state;
    const you = participants.find(({ isYou }) => isYou);
    const isTutorHere = participants.some(({ role }) => role === UserRole.Tutor);
    const canModerate = you?.role === UserRole.Tutor || you?.role === UserRole.Admin;
    const leave = () => {
      if (you?.role === UserRole.Tutor) {
        reportLeaving.mutate({ id: lessonId });
      }
      onLeave();
    };

    return (
      <Column gap="lg">
        <div role="status" className="sr-only">
          {t("connected")}
        </div>
        {closesWithoutTutorAt && !isTutorHere && (
          <Banner variant="warning" title={t("tutorAway")}>
            {t("closesAt", { time: format.dateTime(closesWithoutTutorAt, "time") })}
          </Banner>
        )}
        {isReconnecting && <Banner variant="warning" title={t("reconnecting")} />}
        {isSoundBlocked && (
          <Banner
            variant="warning"
            title={t("soundBlocked")}
            actions={
              <Button variant="outline" size="sm" onClick={() => void connection.allowSound()}>
                {t("allowSound")}
              </Button>
            }
          />
        )}
        {wasMuted && (
          <Banner variant="info" title={t("muted")}>
            {t("mutedDescription")}
          </Banner>
        )}
        <DeviceProblems
          problems={problems}
          onRetry={(kinds) => kinds.forEach((kind) => void connection.turn(kind, true))}
        />
        {canModerate && <HandQueue lessonId={lessonId} participants={participants} />}
        {canModerate && (
          <SectionErrorBoundary>
            <Suspense fallback={null}>
              <RemovedParticipants lessonId={lessonId} />
            </Suspense>
          </SectionErrorBoundary>
        )}
        <CallStage lessonId={lessonId} participants={participants} canModerate={canModerate} />
        <CallControls canEnd={canModerate} you={you} connection={connection} onLeave={leave}>
          {you?.role === UserRole.Student && <HandToggle lessonId={lessonId} isRaised={you.handRaisedAt !== null} />}
          {canModerate && <EndCallButton isPending={isEnding} error={endError} onEnd={end} />}
        </CallControls>
        {children}
      </Column>
    );
  }

  if (state.status === "failed" || state.status === "joinedElsewhere") {
    return (
      <EmptyState
        role="alert"
        illustration={<ErrorIllustration />}
        title={state.status === "failed" ? t("failed") : t("joinedElsewhere")}
        description={state.status === "failed" ? toErrorMessage(state.error) : t("joinedElsewhereDescription")}
        actions={
          <>
            <Button onClick={() => connection.open()}>{t("rejoin")}</Button>
            <Button variant="outline" onClick={onLeave}>
              {t("back")}
            </Button>
          </>
        }
      />
    );
  }

  return (
    <Column align="center" gap="lg" padding="xl">
      <Column role="status" align="center">
        <Spinner />
        {isEnding ? t("ending") : state.status === "rejoining" ? t("reconnecting") : t("connecting")}
      </Column>
      <Button variant="outline" onClick={onLeave}>
        {t("leave")}
      </Button>
    </Column>
  );
}

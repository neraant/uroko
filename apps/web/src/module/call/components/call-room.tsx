import { UserRole } from "@workspace/contract/auth/auth.schema";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { useTranslations } from "next-intl";
import { type PropsWithChildren, Suspense, useEffect, useEffectEvent } from "react";
import { CallControls } from "@/module/call/components/call-controls";
import { CallStage } from "@/module/call/components/call-stage";
import { DeviceProblems } from "@/module/call/components/device-problems";
import { RemovedParticipants } from "@/module/call/components/removed-participants";
import { useCallRoom } from "@/module/call/hooks/use-call-room";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";

type CallRoomProps = PropsWithChildren<{
  lessonId: string;
  devices: CallDevicesType;
  onLeave: () => void;
  onEndedByServer: () => void;
}>;

export function CallRoom({ lessonId, devices, onLeave, onEndedByServer, children }: CallRoomProps) {
  const t = useTranslations("call.room");
  const toErrorMessage = useErrorMessage();
  const { state, connection } = useCallRoom(lessonId, devices);
  const handleEnd = useEffectEvent(onEndedByServer);
  const isEndedByServer = state.status === "endedByServer";

  useEffect(() => {
    if (isEndedByServer) {
      handleEnd();
    }
  }, [isEndedByServer]);

  if (state.status === "connected") {
    const { participants, problems, isReconnecting, isSoundBlocked, wasMuted } = state;
    const you = participants.find(({ isYou }) => isYou);
    const canModerate = you?.role === UserRole.Tutor || you?.role === UserRole.Admin;

    return (
      <Column gap="lg">
        <div role="status" className="sr-only">
          {t("connected")}
        </div>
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
        {canModerate && (
          <SectionErrorBoundary>
            <Suspense fallback={null}>
              <RemovedParticipants lessonId={lessonId} />
            </Suspense>
          </SectionErrorBoundary>
        )}
        <CallStage lessonId={lessonId} participants={participants} canModerate={canModerate} />
        <CallControls you={you} connection={connection} onLeave={onLeave} />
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
        {state.status === "rejoining" ? t("reconnecting") : t("connecting")}
      </Column>
      <Button variant="outline" onClick={onLeave}>
        {t("leave")}
      </Button>
    </Column>
  );
}

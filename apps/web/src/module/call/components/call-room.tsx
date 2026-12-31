import { UserRole } from "@workspace/contract/auth/auth.schema";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useEffectEvent } from "react";
import { CallControls } from "@/module/call/components/call-controls";
import { CallStage } from "@/module/call/components/call-stage";
import { CallWorkspace, type CallPanelContentType } from "@/module/call/components/call-workspace";
import { DeviceProblems } from "@/module/call/components/device-problems";
import { RemovedParticipants } from "@/module/call/components/removed-participants";
import { useCallRoom } from "@/module/call/hooks/use-call-room";
import type { CallConnection, CallStateType } from "@/module/call/utils/call.connection";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";

type CallRoomProps = {
  lessonId: string;
  devices: CallDevicesType;
  panels: CallPanelContentType[];
  onLeave: () => void;
  onEndedByServer: () => void;
};

export function CallRoom({ lessonId, devices, panels, onLeave, onEndedByServer }: CallRoomProps) {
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

  if (state.status !== "connected" && state.status !== "rejoining") {
    return <Connecting text={t("connecting")} onLeave={onLeave} />;
  }

  const isConnected = state.status === "connected";
  const you = isConnected ? state.participants.find(({ isYou }) => isYou) : undefined;
  const canModerate = you?.role === UserRole.Tutor || you?.role === UserRole.Admin;

  return (
    <CallWorkspace
      panels={panels}
      notices={
        isConnected && (
          <CallNotices lessonId={lessonId} state={state} connection={connection} canModerate={canModerate} />
        )
      }
      video={
        isConnected ? (
          <>
            <div role="status" className="sr-only">
              {t("connected")}
            </div>
            <CallStage lessonId={lessonId} participants={state.participants} canModerate={canModerate} />
          </>
        ) : (
          <Connecting text={t("reconnecting")} onLeave={onLeave} />
        )
      }
      controls={isConnected && <CallControls you={you} connection={connection} onLeave={onLeave} />}
    />
  );
}

type CallNoticesProps = {
  lessonId: string;
  state: Extract<CallStateType, { status: "connected" }>;
  connection: CallConnection;
  canModerate: boolean;
};

function CallNotices({ lessonId, state, connection, canModerate }: CallNoticesProps) {
  const t = useTranslations("call.room");

  return (
    <>
      {state.isReconnecting && <Banner variant="warning" title={t("reconnecting")} />}
      {state.isSoundBlocked && (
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
      {state.wasMuted && (
        <Banner variant="info" title={t("muted")}>
          {t("mutedDescription")}
        </Banner>
      )}
      <DeviceProblems
        problems={state.problems}
        onRetry={(kinds) => kinds.forEach((kind) => void connection.turn(kind, true))}
      />
      {canModerate && (
        <SectionErrorBoundary>
          <Suspense fallback={null}>
            <RemovedParticipants lessonId={lessonId} />
          </Suspense>
        </SectionErrorBoundary>
      )}
    </>
  );
}

function Connecting({ text, onLeave }: { text: string; onLeave: () => void }) {
  const t = useTranslations("call.room");

  return (
    <Column align="center" gap="lg" padding="xl">
      <Column role="status" align="center">
        <Spinner />
        {text}
      </Column>
      <Button variant="outline" onClick={onLeave}>
        {t("leave")}
      </Button>
    </Column>
  );
}

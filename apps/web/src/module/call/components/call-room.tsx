import { useMutation } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { EyeIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Suspense, useEffect, useEffectEvent } from "react";
import { CallControls } from "@/module/call/components/call-controls";
import { CallStage } from "@/module/call/components/call-stage";
import { CallWorkspace, type CallPanelContentType } from "@/module/call/components/call-workspace";
import { DeviceProblems } from "@/module/call/components/device-problems";
import { EndCallButton } from "@/module/call/components/end-call-button";
import { HandQueue } from "@/module/call/components/hand-queue";
import { HandToggle } from "@/module/call/components/hand-toggle";
import { RemovedParticipants } from "@/module/call/components/removed-participants";
import { ShownMaterial } from "@/module/call/components/shown-material";
import { useCallPanels } from "@/module/call/hooks/use-call-panels";
import { useCallRoom } from "@/module/call/hooks/use-call-room";
import { useEndCall } from "@/module/call/hooks/use-end-call";
import { useShownMaterial } from "@/module/call/hooks/use-shown-material";
import type { CallConnection, CallStateType } from "@/module/call/utils/call.connection";
import { ShowPanelContext } from "@/module/call/utils/show-panel.context";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type CallRoomProps = {
  lessonId: string;
  devices: CallDevicesType;
  panels: CallPanelContentType[];
  closesWithoutTutorAt: Date | null;
  onLeave: () => void;
  onEndedByServer: () => void;
};

export function CallRoom({ lessonId, devices, panels, closesWithoutTutorAt, onLeave, onEndedByServer }: CallRoomProps) {
  const t = useTranslations("call.room");
  const toErrorMessage = useErrorMessage();
  const { state, connection } = useCallRoom(lessonId, devices);
  const layout = useCallPanels();
  const shownFileId = useShownMaterial(lessonId, () => layout.show("shown"));
  const handleEnd = useEffectEvent(onEndedByServer);
  const { end, isEnding, error: endError } = useEndCall(lessonId);
  const reportLeaving = useMutation(orpc.call.leave.mutationOptions());
  const isEndedByServer = state.status === "endedByServer" && !isEnding;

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
    return <Connecting text={isEnding ? t("ending") : t("connecting")} onLeave={onLeave} />;
  }

  const isConnected = state.status === "connected";
  const you = isConnected ? state.participants.find(({ isYou }) => isYou) : undefined;
  const canModerate = you?.role === UserRole.Tutor || you?.role === UserRole.Admin;

  const shownPanel: CallPanelContentType | null = shownFileId
    ? {
        id: "shown",
        title: t("shownToAll"),
        icon: EyeIcon,
        content: (
          <SectionErrorBoundary key={shownFileId}>
            <Suspense fallback={<ShownMaterial.Skeleton />}>
              <ShownMaterial fileId={shownFileId} />
            </Suspense>
          </SectionErrorBoundary>
        ),
      }
    : null;

  function leave() {
    if (you?.role === UserRole.Tutor) {
      reportLeaving.mutate({ id: lessonId });
    }
    onLeave();
  }

  return (
    <ShowPanelContext value={layout.show}>
      <CallWorkspace
        panels={shownPanel ? [...panels, shownPanel] : panels}
        layout={layout}
        notices={
          isConnected && (
            <CallNotices
              closesWithoutTutorAt={closesWithoutTutorAt}
              lessonId={lessonId}
              state={state}
              connection={connection}
              canModerate={canModerate}
            />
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
            <Connecting text={isEnding ? t("ending") : t("reconnecting")} onLeave={onLeave} />
          )
        }
        controls={
          isConnected && (
            <CallControls canEnd={canModerate} you={you} connection={connection} onLeave={leave}>
              {you?.role === UserRole.Student && (
                <HandToggle lessonId={lessonId} isRaised={you.handRaisedAt !== null} />
              )}
              {canModerate && <EndCallButton isPending={isEnding} error={endError} onEnd={end} />}
            </CallControls>
          )
        }
      />
    </ShowPanelContext>
  );
}

type CallNoticesProps = {
  lessonId: string;
  state: Extract<CallStateType, { status: "connected" }>;
  connection: CallConnection;
  closesWithoutTutorAt: Date | null;
  canModerate: boolean;
};

function CallNotices({ lessonId, state, connection, closesWithoutTutorAt, canModerate }: CallNoticesProps) {
  const t = useTranslations("call.room");
  const format = useFormatter();
  const isTutorHere = state.participants.some(({ role }) => role === UserRole.Tutor);

  return (
    <>
      {closesWithoutTutorAt && !isTutorHere && (
        <Banner variant="warning" title={t("tutorAway")}>
          {t("closesAt", { time: format.dateTime(closesWithoutTutorAt, "time") })}
        </Banner>
      )}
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
      {canModerate && <HandQueue lessonId={lessonId} participants={state.participants} />}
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

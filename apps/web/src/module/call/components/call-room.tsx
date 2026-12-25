import { UserRole } from "@workspace/contract/auth/auth.schema";
import { ErrorIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import { useTranslations } from "next-intl";
import type { PropsWithChildren } from "react";
import { type CallParticipantType, useCallRoom } from "@/module/call/hooks/use-call-room";
import { useErrorMessage } from "@/shared/error/use-error-message";

type CallRoomProps = PropsWithChildren<{
  lessonId: string;
  onRejoin: () => void;
  onLeave: () => void;
}>;

export function CallRoom({ lessonId, onRejoin, onLeave, children }: CallRoomProps) {
  const t = useTranslations("call.room");
  const toErrorMessage = useErrorMessage();
  const room = useCallRoom(lessonId);

  if (room.status === "connecting") {
    return (
      <Column role="status" align="center" padding="xl">
        <Spinner />
        {t("connecting")}
      </Column>
    );
  }

  if (room.status === "connected") {
    return (
      <Column gap="xl">
        <Row justify="between">
          <div role="status">{t("connected")}</div>
          <Button variant="destructive" onClick={onLeave}>
            {t("leave")}
          </Button>
        </Row>
        <ParticipantList participants={room.participants} />
        {children}
      </Column>
    );
  }

  return (
    <EmptyState
      role="alert"
      illustration={<ErrorIllustration />}
      title={room.status === "failed" ? t("failed") : t("disconnected")}
      description={room.status === "failed" ? toErrorMessage(room.error) : t("disconnectedDescription")}
      actions={
        <>
          <Button onClick={onRejoin}>{t("rejoin")}</Button>
          <Button variant="outline" onClick={onLeave}>
            {t("back")}
          </Button>
        </>
      }
    />
  );
}

function ParticipantList({ participants }: { participants: CallParticipantType[] }) {
  const t = useTranslations("call.room");

  return (
    <Card as="section" aria-label={t("participants")}>
      <Column as="ul">
        {participants.map(({ id, name, role, isYou }) => (
          <Row as="li" key={id}>
            <UserAvatar name={name} />
            {name}
            {isYou && <Badge variant="outline">{t("you")}</Badge>}
            {role === UserRole.Tutor && <Badge variant="info">{t("tutor")}</Badge>}
            {role === UserRole.Admin && <Badge variant="warning">{t("admin")}</Badge>}
          </Row>
        ))}
      </Column>
    </Card>
  );
}

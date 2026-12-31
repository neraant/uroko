import { UserRole } from "@workspace/contract/auth/auth.schema";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import { cn } from "@workspace/design-system/lib/utils";
import { HandIcon, MicIcon, MicOffIcon, WifiLowIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TrackSound, TrackVideo } from "@/module/call/components/track-media";
import type { CallParticipantType } from "@/module/call/utils/call.connection";

type ParticipantTileProps = { participant: CallParticipantType; menu: ReactNode };

export function ParticipantTile({ participant, menu }: ParticipantTileProps) {
  const t = useTranslations("call.room");
  const { name, role, isYou, camera, sounds, isMicrophoneOn, isSpeaking, isConnectionWeak, handRaisedAt } = participant;
  const MicrophoneIcon = isMicrophoneOn ? MicIcon : MicOffIcon;

  return (
    <li
      className={cn(
        "relative flex aspect-video min-w-0 items-center justify-center overflow-hidden rounded-2xl bg-muted",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-2xl",
        isYou && "group-data-split/workspace:order-last",
        isSpeaking && "after:border-4 after:border-mint",
      )}
    >
      {camera ? (
        <TrackVideo track={camera} label={t("camera", { name })} isMirrored={isYou} />
      ) : (
        <UserAvatar name={name} className="size-16 text-xl" />
      )}
      {sounds.map((sound) => (
        <TrackSound key={sound.sid} track={sound} />
      ))}
      <div className="absolute inset-x-2 bottom-2 flex flex-wrap items-center gap-1">
        <Badge variant="secondary" className="max-w-full min-w-0">
          <MicrophoneIcon role="img" aria-label={isMicrophoneOn ? t("microphoneOn") : t("microphoneOff")} />
          <span className="truncate">{name}</span>
        </Badge>
        {isYou && <Badge variant="secondary">{t("you")}</Badge>}
        {role === UserRole.Tutor && <Badge variant="info">{t("tutor")}</Badge>}
        {role === UserRole.Admin && <Badge variant="warning">{t("admin")}</Badge>}
        {handRaisedAt && (
          <Badge variant="info">
            <HandIcon aria-hidden />
            {t("handRaised")}
          </Badge>
        )}
        {isConnectionWeak && (
          <Badge variant="destructive">
            <WifiLowIcon aria-hidden />
            {t("weakConnection")}
          </Badge>
        )}
      </div>
      <div className="absolute top-2 right-2">{menu}</div>
    </li>
  );
}

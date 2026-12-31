import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { PhoneOffIcon, ScreenShareIcon, ScreenShareOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { DeviceToggle } from "@/module/call/components/device-toggle";
import type { CallConnection, CallParticipantType } from "@/module/call/utils/call.connection";
import type { DeviceKindType } from "@/module/call/utils/capture-devices";

type CallControlsProps = {
  canEnd: boolean;
  you: CallParticipantType | undefined;
  connection: CallConnection;
  onLeave: () => void;
  children: ReactNode;
};

export function CallControls({ canEnd, you, connection, onLeave, children }: CallControlsProps) {
  const t = useTranslations("call.room");
  const [pending, setPending] = useState<readonly (DeviceKindType | "screen")[]>([]);
  const isSharing = Boolean(you?.screen);
  const canShare = "mediaDevices" in navigator && "getDisplayMedia" in navigator.mediaDevices;
  const screenLabel = isSharing ? t("stopSharing") : t("shareScreen");
  const ScreenIcon = isSharing ? ScreenShareOffIcon : ScreenShareIcon;

  async function run(control: DeviceKindType | "screen", change: () => Promise<void>) {
    setPending((controls) => [...controls, control]);
    try {
      await change();
    } catch {
      toast.add({ title: t("screenFailed"), type: "error" });
    } finally {
      setPending((controls) => controls.filter((other) => other !== control));
    }
  }

  const renderToggle = (kind: DeviceKindType, isOn: boolean) => (
    <DeviceToggle
      kind={kind}
      isOn={isOn}
      isPending={pending.includes(kind)}
      isCompactOnPhone
      onChange={(next) => void run(kind, () => connection.turn(kind, next))}
    />
  );

  return (
    <Row
      role="group"
      aria-label={t("controls")}
      justify="center"
      className="sticky bottom-4 z-10 mx-auto rounded-2xl border border-border bg-card p-3 shadow-popup"
    >
      {renderToggle("microphone", you?.isMicrophoneOn ?? false)}
      {renderToggle("camera", Boolean(you?.camera))}
      {canShare && (
        <Button
          variant="outline"
          aria-label={screenLabel}
          disabled={pending.includes("screen")}
          onClick={() => void run("screen", () => connection.shareScreen(!isSharing))}
        >
          <ScreenIcon aria-hidden />
          <span className="hidden sm:inline">{screenLabel}</span>
        </Button>
      )}
      {children}
      <Button variant={canEnd ? "outline" : "destructive"} aria-label={t("leave")} onClick={onLeave}>
        <PhoneOffIcon aria-hidden />
        <span className="hidden sm:inline">{t("leave")}</span>
      </Button>
    </Row>
  );
}

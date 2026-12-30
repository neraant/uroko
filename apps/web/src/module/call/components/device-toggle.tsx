import { Button } from "@workspace/design-system/components/ui/button";
import { cn } from "@workspace/design-system/lib/utils";
import { CameraIcon, CameraOffIcon, MicIcon, MicOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { DeviceKindType } from "@/module/call/utils/capture-devices";

const ICONS = {
  camera: { on: CameraIcon, off: CameraOffIcon },
  microphone: { on: MicIcon, off: MicOffIcon },
} as const;

type DeviceToggleProps = {
  kind: DeviceKindType;
  isOn: boolean;
  isPending: boolean;
  isCompactOnPhone?: boolean;
  onChange: (isOn: boolean) => void;
};

export function DeviceToggle({ kind, isOn, isPending, isCompactOnPhone = false, onChange }: DeviceToggleProps) {
  const t = useTranslations(`call.deviceTest.${kind}`);
  const Icon = ICONS[kind][isOn ? "on" : "off"];

  const label = isOn ? t("turnOff") : t("turnOn");

  return (
    <Button variant="outline" aria-label={label} onClick={() => onChange(!isOn)} disabled={isPending}>
      <Icon aria-hidden />
      <span className={cn(isCompactOnPhone && "hidden sm:inline")}>{label}</span>
    </Button>
  );
}

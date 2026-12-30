import { Button } from "@workspace/design-system/components/ui/button";
import { FieldDescription } from "@workspace/design-system/components/ui/field";
import { Volume2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DeviceSelect } from "@/module/call/components/device-select";
import { playTestSound } from "@/module/call/utils/play-test-sound";

type SoundStateType = "idle" | "playing" | "played" | "failed";

const HINT = { idle: "hint", playing: "hint", played: "played", failed: "failed" } as const;

type SpeakerTestProps = {
  devices: MediaDeviceInfo[];
  chosenId: string | undefined;
  onChoose: (speakerId: string) => void;
};

export function SpeakerTest({ devices, chosenId, onChoose }: SpeakerTestProps) {
  const t = useTranslations("call.deviceTest.speaker");
  const [sound, setSound] = useState<SoundStateType>("idle");
  const canChoose = "setSinkId" in HTMLMediaElement.prototype;
  const speakers = canChoose ? devices.filter(({ kind }) => kind === "audiooutput") : [];
  const speaker = speakers.find(({ deviceId }) => deviceId === chosenId) ?? speakers[0];

  async function play() {
    setSound("playing");
    try {
      await playTestSound(speaker?.deviceId);
      setSound("played");
    } catch {
      setSound("failed");
    }
  }

  return (
    <DeviceSelect
      label={t("label")}
      placeholder={t("systemDefault")}
      devices={speakers}
      value={speaker?.deviceId}
      onChoose={onChoose}
    >
      <Button variant="outline" onClick={play} disabled={sound === "playing"}>
        <Volume2Icon aria-hidden />
        {sound === "playing" ? t("playing") : t("play")}
      </Button>
      <div role="status">
        <FieldDescription>{t(HINT[sound])}</FieldDescription>
      </div>
    </DeviceSelect>
  );
}

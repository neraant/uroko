"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { CameraIcon, CameraOffIcon, MicIcon, MicOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { CameraPreview } from "@/module/call/components/camera-preview";
import { DeviceProblems } from "@/module/call/components/device-problems";
import { DeviceSelect } from "@/module/call/components/device-select";
import { MicrophoneLevel } from "@/module/call/components/microphone-level";
import { SpeakerTest } from "@/module/call/components/speaker-test";
import { type DeviceStateType, useDeviceTest } from "@/module/call/hooks/use-device-test";
import { DEVICE_KINDS, type DeviceKindType } from "@/module/call/utils/capture-devices";

const ICONS = {
  camera: { on: CameraIcon, off: CameraOffIcon },
  microphone: { on: MicIcon, off: MicOffIcon },
} as const;

const INPUT_KIND = { camera: "videoinput", microphone: "audioinput" } as const;

const GRID = "grid items-start gap-6 md:grid-cols-[3fr_2fr]";

export function DeviceTest() {
  use(browser());
  const t = useTranslations("call.deviceTest");
  const { states, devices, turnOn, turnOff, choose } = useDeviceTest();

  function renderSelect(kind: DeviceKindType) {
    const state = states[kind];

    return (
      <DeviceSelect
        label={t(`${kind}.label`)}
        placeholder={t(`${kind}.isOff`)}
        devices={devices.filter((device) => device.kind === INPUT_KIND[kind])}
        value={state.status === "on" ? state.track.getSettings().deviceId : undefined}
        onChoose={(deviceId) => choose(kind, deviceId)}
      >
        {kind === "microphone" && state.status === "on" && <MicrophoneLevel key={state.track.id} track={state.track} />}
      </DeviceSelect>
    );
  }

  return (
    <Column gap="lg">
      <DeviceProblems states={states} onRetry={turnOn} />
      <div className={GRID}>
        <Column gap="md">
          <CameraPreview camera={states.camera} />
          <Row justify="center">
            {DEVICE_KINDS.map((kind) => (
              <DeviceToggle
                key={kind}
                kind={kind}
                state={states[kind]}
                onTurnOn={() => turnOn([kind])}
                onTurnOff={() => turnOff(kind)}
              />
            ))}
          </Row>
        </Column>
        <Card gap="xl">
          {renderSelect("camera")}
          {renderSelect("microphone")}
          <SpeakerTest devices={devices} />
        </Card>
      </div>
    </Column>
  );
}

function DeviceTestSkeleton() {
  return (
    <div className={GRID} aria-hidden>
      <Skeleton className="aspect-video rounded-2xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

DeviceTest.Skeleton = DeviceTestSkeleton;

type DeviceToggleProps = {
  kind: DeviceKindType;
  state: DeviceStateType;
  onTurnOn: () => void;
  onTurnOff: () => void;
};

function DeviceToggle({ kind, state, onTurnOn, onTurnOff }: DeviceToggleProps) {
  const t = useTranslations(`call.deviceTest.${kind}`);
  const isOn = state.status === "on";
  const Icon = ICONS[kind][isOn ? "on" : "off"];

  return (
    <Button variant="outline" onClick={isOn ? onTurnOff : onTurnOn} disabled={state.status === "pending"}>
      <Icon aria-hidden />
      {isOn ? t("turnOff") : t("turnOn")}
    </Button>
  );
}

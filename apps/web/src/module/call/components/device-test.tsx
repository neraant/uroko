"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { CameraPreview } from "@/module/call/components/camera-preview";
import { DeviceProblems } from "@/module/call/components/device-problems";
import { DeviceSelect } from "@/module/call/components/device-select";
import { DeviceToggle } from "@/module/call/components/device-toggle";
import { MicrophoneLevel } from "@/module/call/components/microphone-level";
import { SpeakerTest } from "@/module/call/components/speaker-test";
import type { DeviceTestType } from "@/module/call/hooks/use-device-test";
import { DEVICE_KINDS, type DeviceKindType, type DeviceProblemType } from "@/module/call/utils/capture-devices";

const INPUT_KIND = { camera: "videoinput", microphone: "audioinput" } as const;

const GRID = "grid items-start gap-6 md:grid-cols-[3fr_2fr]";

export function DeviceTest({ test }: { test: DeviceTestType }) {
  const t = useTranslations("call.deviceTest");
  const { states, devices, speakerId, turnOn, turnOff, choose, chooseSpeaker } = test;

  function getProblem(kind: DeviceKindType): DeviceProblemType | undefined {
    const state = states[kind];
    return state.status === "failed" ? state.problem : undefined;
  }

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
      <DeviceProblems
        problems={{ camera: getProblem("camera"), microphone: getProblem("microphone") }}
        onRetry={turnOn}
        canJoinWithout
      />
      <div className={GRID}>
        <Column gap="md">
          <CameraPreview camera={states.camera} />
          <Row justify="center">
            {DEVICE_KINDS.map((kind) => (
              <DeviceToggle
                key={kind}
                kind={kind}
                isOn={states[kind].status === "on"}
                isPending={states[kind].status === "pending"}
                onChange={(isOn) => (isOn ? turnOn([kind]) : turnOff(kind))}
              />
            ))}
          </Row>
        </Column>
        <Card gap="xl">
          {renderSelect("camera")}
          {renderSelect("microphone")}
          <SpeakerTest devices={devices} chosenId={speakerId} onChoose={chooseSpeaker} />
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

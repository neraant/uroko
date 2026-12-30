import { useCallback, useEffect, useRef, useState } from "react";
import type { CallDevicesType } from "@/module/call/utils/call-devices.type";
import {
  type CapturedDeviceType,
  captureDevices,
  type ChosenDevicesType,
  DEVICE_KINDS,
  type DeviceKindType,
} from "@/module/call/utils/capture-devices";

export type DeviceStateType = CapturedDeviceType | { status: "pending" | "off" };

type DeviceStatesType = Record<DeviceKindType, DeviceStateType>;

const PENDING: DeviceStatesType = { camera: { status: "pending" }, microphone: { status: "pending" } };

export type DeviceTestType = ReturnType<typeof useDeviceTest>;

export function useDeviceTest() {
  const [states, setStates] = useState(PENDING);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [speakerId, chooseSpeaker] = useState<string>();
  const chosen = useRef<ChosenDevicesType>({});
  const captures = useRef<Partial<Record<DeviceKindType, AbortController>>>({});

  const capture = useCallback(async (kinds: readonly DeviceKindType[]) => {
    const current = new Map(kinds.map((kind) => [kind, new AbortController()]));
    for (const [kind, controller] of current) {
      captures.current[kind]?.abort();
      captures.current[kind] = controller;
    }

    const captured = await captureDevices(kinds, chosen.current);

    for (const [kind, { signal }] of current) {
      const state = captured[kind];
      if (state?.status === "on") {
        if (signal.aborted) {
          state.track.stop();
          continue;
        }
        signal.addEventListener("abort", () => state.track.stop());
      }
      if (state && !signal.aborted) {
        setStates((previous) => ({ ...previous, [kind]: state }));
      }
    }
    setDevices(await listDevices());
  }, []);

  useEffect(() => {
    const running = captures.current;
    const controller = new AbortController();
    void capture(DEVICE_KINDS);
    if ("mediaDevices" in navigator) {
      navigator.mediaDevices.addEventListener("devicechange", () => void listDevices().then(setDevices), {
        signal: controller.signal,
      });
    }

    return () => {
      controller.abort();
      DEVICE_KINDS.forEach((kind) => running[kind]?.abort());
    };
  }, [capture]);

  useEffect(() => {
    const controller = new AbortController();
    for (const kind of DEVICE_KINDS) {
      const state = states[kind];
      if (state.status === "on") {
        state.track.addEventListener("ended", () => void capture([kind]), { signal: controller.signal });
      }
    }
    return () => controller.abort();
  }, [states, capture]);

  function turnOn(kinds: readonly DeviceKindType[]) {
    setStates((previous) => ({
      ...previous,
      ...Object.fromEntries(kinds.map((kind) => [kind, { status: "pending" }])),
    }));
    void capture(kinds);
  }

  function turnOff(kind: DeviceKindType) {
    captures.current[kind]?.abort();
    setStates((previous) => ({ ...previous, [kind]: { status: "off" } }));
  }

  function choose(kind: DeviceKindType, deviceId: string) {
    chosen.current[kind] = deviceId;
    turnOn([kind]);
  }

  function getChosenDevices(): CallDevicesType {
    const toDevice = (kind: DeviceKindType) => ({
      isOn: states[kind].status === "on" || states[kind].status === "pending",
      deviceId: chosen.current[kind],
    });
    return { camera: toDevice("camera"), microphone: toDevice("microphone"), speakerId };
  }

  return { states, devices, speakerId, turnOn, turnOff, choose, chooseSpeaker, getChosenDevices };
}

async function listDevices(): Promise<MediaDeviceInfo[]> {
  return "mediaDevices" in navigator ? navigator.mediaDevices.enumerateDevices() : [];
}

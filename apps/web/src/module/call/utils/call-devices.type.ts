import type { DeviceKindType } from "@/module/call/utils/capture-devices";

export type CallDevicesType = Record<DeviceKindType, { isOn: boolean; deviceId: string | undefined }> & {
  speakerId: string | undefined;
};

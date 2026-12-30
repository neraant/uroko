export const DEVICE_KINDS = ["camera", "microphone"] as const;

export type DeviceKindType = (typeof DEVICE_KINDS)[number];

export type DeviceProblemType = "blocked" | "missing" | "busy" | "unsupported" | "unknown";

export type CapturedDeviceType =
  { status: "on"; track: MediaStreamTrack } | { status: "failed"; problem: DeviceProblemType };

export type ChosenDevicesType = Partial<Record<DeviceKindType, string>>;

type CapturedDevicesType = Partial<Record<DeviceKindType, CapturedDeviceType>>;

const PROBLEM_BY_ERROR_NAME: Partial<Record<string, DeviceProblemType>> = {
  NotAllowedError: "blocked",
  SecurityError: "blocked",
  NotFoundError: "missing",
  NotReadableError: "busy",
  AbortError: "busy",
};

export async function captureDevices(
  kinds: readonly DeviceKindType[],
  chosen: ChosenDevicesType,
): Promise<CapturedDevicesType> {
  if (!("mediaDevices" in navigator)) {
    return fail(kinds, "unsupported");
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: kinds.includes("camera") && {
        deviceId: exactly(chosen.camera),
        width: { ideal: 960 },
        height: { ideal: 540 },
      },
      audio: kinds.includes("microphone") && { deviceId: exactly(chosen.microphone) },
    });
    return Object.fromEntries(
      stream.getTracks().map((track) => [track.kind === "video" ? "camera" : "microphone", { status: "on", track }]),
    );
  } catch (error) {
    if (error instanceof OverconstrainedError && kinds.some((kind) => chosen[kind])) {
      return captureDevices(kinds, {});
    }
    const problem = toDeviceProblem(error);
    return kinds.length === 1 ? fail(kinds, problem) : captureSeparately(kinds, chosen, problem);
  }
}

export function toDeviceProblem(error: unknown): DeviceProblemType {
  return (error instanceof DOMException && PROBLEM_BY_ERROR_NAME[error.name]) || "unknown";
}

function exactly(deviceId: string | undefined): ConstrainDOMString | undefined {
  return deviceId === undefined ? undefined : { exact: deviceId };
}

async function captureSeparately(
  kinds: readonly DeviceKindType[],
  chosen: ChosenDevicesType,
  problem: DeviceProblemType,
): Promise<CapturedDevicesType> {
  const captured: CapturedDevicesType = {};
  const blocked = problem === "blocked" ? await listBlocked(kinds) : [];
  const isRefusedInPrompt = problem === "blocked" && blocked.length === 0;

  for (const kind of kinds) {
    Object.assign(
      captured,
      isRefusedInPrompt || blocked.includes(kind) ? fail([kind], "blocked") : await captureDevices([kind], chosen),
    );
  }
  return captured;
}

async function listBlocked(kinds: readonly DeviceKindType[]): Promise<DeviceKindType[]> {
  const states = await Promise.all(
    kinds.map(async (name) => {
      try {
        return (await navigator.permissions.query({ name })).state;
      } catch {
        return "prompt";
      }
    }),
  );
  return kinds.filter((_, index) => states[index] === "denied");
}

function fail(kinds: readonly DeviceKindType[], problem: DeviceProblemType): CapturedDevicesType {
  return Object.fromEntries(kinds.map((kind) => [kind, { status: "failed", problem }]));
}

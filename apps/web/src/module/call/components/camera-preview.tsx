import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import type { DeviceStateType } from "@/module/call/hooks/use-device-test";

export function CameraPreview({ camera }: { camera: DeviceStateType }) {
  const t = useTranslations("call.deviceTest.camera");

  return (
    <div className="flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground has-[video]:p-0">
      {camera.status === "on" && <CameraVideo track={camera.track} label={t("preview")} />}
      {camera.status === "pending" && (
        <div role="status" className="flex flex-col items-center gap-3">
          <Spinner />
          {t("allowAccess")}
        </div>
      )}
      {(camera.status === "off" || camera.status === "failed") && t("isOff")}
    </div>
  );
}

function CameraVideo({ track, label }: { track: MediaStreamTrack; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = new MediaStream([track]);
    }
  }, [track]);

  return (
    <video ref={ref} aria-label={label} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
  );
}

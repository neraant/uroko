import Image from "next/image";
import type { ViewProps } from "@/shared/file/viewer/view-props.type";
import { ZoomArea } from "@/shared/file/viewer/zoom-area";

export function ImageView({ name, url, zoom, onReady, onError }: ViewProps) {
  return (
    <ZoomArea label={name} zoom={zoom} startsAt="middle" className="h-[calc(100%*var(--zoom))]">
      <Image unoptimized fill src={url} alt={name} onLoad={onReady} onError={onError} className="object-contain" />
    </ZoomArea>
  );
}

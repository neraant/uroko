import Image from "next/image";
import type { ViewProps } from "@/shared/file/viewer/view-props.type";
import { ZoomArea } from "@/shared/file/viewer/zoom-area";

export function ImageView({ file, zoom, onReady, onError }: ViewProps) {
  return (
    <ZoomArea label={file.name} zoom={zoom} startsAt="middle" className="h-[calc(100%*var(--zoom))]">
      <Image
        unoptimized
        fill
        src={file.url}
        alt={file.name}
        onLoad={onReady}
        onError={onError}
        className="object-contain"
      />
    </ZoomArea>
  );
}

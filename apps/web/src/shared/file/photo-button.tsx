import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { cn } from "@workspace/design-system/lib/utils";
import { CameraIcon } from "lucide-react";
import { useTranslations } from "next-intl";

type PhotoButtonProps = {
  onPhotoTake: (files: File[]) => void;
};

export function PhotoButton({ onPhotoTake }: PhotoButtonProps) {
  const t = useTranslations("file.upload");

  return (
    <label
      className={cn(
        buttonVariants({ variant: "outline" }),
        "hidden cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring pointer-coarse:inline-flex",
      )}
    >
      <input
        type="file"
        accept="image/jpeg"
        capture="environment"
        className="sr-only"
        onChange={(event) => {
          onPhotoTake(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <CameraIcon aria-hidden />
      {t("takePhoto")}
    </label>
  );
}

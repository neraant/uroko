import { EyeIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import type { CallPanelContentType } from "@/module/call/components/call-workspace";
import { ShownMaterial } from "@/module/call/components/shown-material";
import type { CallPanelsLayoutType } from "@/module/call/hooks/use-call-panels";
import { useShownMaterial } from "@/module/call/hooks/use-shown-material";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";

export function useShownPanel(lessonId: string, layout: CallPanelsLayoutType): CallPanelContentType[] {
  const t = useTranslations("call.room");
  const fileId = useShownMaterial(lessonId, () => layout.show("shown"));

  if (!fileId) {
    return [];
  }
  return [
    {
      id: "shown",
      title: t("shownToAll"),
      icon: EyeIcon,
      content: (
        <SectionErrorBoundary key={fileId}>
          <Suspense fallback={<ShownMaterial.Skeleton />}>
            <ShownMaterial fileId={fileId} />
          </Suspense>
        </SectionErrorBoundary>
      ),
    },
  ];
}

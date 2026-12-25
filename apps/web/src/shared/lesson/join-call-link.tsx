import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { VideoIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { routes } from "@/shared/routes.const";

export function JoinCallLink({ lessonId }: { lessonId: string }) {
  const t = useTranslations("call");

  return (
    <Link href={`${routes.lessons}/${lessonId}/call`} className={buttonVariants()}>
      <VideoIcon aria-hidden />
      {t("join")}
    </Link>
  );
}

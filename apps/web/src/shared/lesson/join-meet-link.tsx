import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { VideoIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export function JoinMeetLink({ meetUrl }: { meetUrl: string }) {
  const t = useTranslations("call.meet");

  return (
    <a href={meetUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
      <VideoIcon aria-hidden />
      {t("join")}
    </a>
  );
}

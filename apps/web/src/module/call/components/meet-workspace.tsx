import { type CallDtoType, CallStatus } from "@workspace/contract/call/call.schema";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type CallPanelContentType, CallWorkspace } from "@/module/call/components/call-workspace";
import { MeetActions } from "@/module/call/components/meet-actions";
import { useCallStatusText } from "@/module/call/hooks/use-call-status-text";
import { routes } from "@/shared/routes.const";

type MeetWorkspaceProps = { lessonId: string; call: CallDtoType; panels: CallPanelContentType[] };

export function MeetWorkspace({ lessonId, call, panels }: MeetWorkspaceProps) {
  const t = useTranslations("call");
  const toStatusText = useCallStatusText();
  const isOpen = call.status === CallStatus.Meet;

  return (
    <CallWorkspace
      panels={panels}
      notices={(!isOpen || call.meetUrl === null) && <Banner variant="info" title={toStatusText(call)} />}
      controls={
        <>
          {isOpen && <MeetActions lessonId={lessonId} call={call} />}
          <Link href={`${routes.lessons}/${lessonId}`} className={buttonVariants({ variant: "outline" })}>
            {t("backToLesson")}
          </Link>
        </>
      }
    />
  );
}

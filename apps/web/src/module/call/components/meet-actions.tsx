import type { CallDtoType } from "@workspace/contract/call/call.schema";
import { useTranslations } from "next-intl";
import { MeetLinkDialog } from "@/module/call/components/meet-link-dialog";
import { JoinMeetLink } from "@/shared/lesson/join-meet-link";

type MeetActionsProps = { lessonId: string; call: CallDtoType };

export function MeetActions({ lessonId, call: { isTutor, meetUrl } }: MeetActionsProps) {
  const t = useTranslations("call.meet");

  return (
    <>
      {isTutor && (
        <MeetLinkDialog lessonId={lessonId} meetUrl={meetUrl} action={meetUrl === null ? t("add") : t("change")} />
      )}
      {meetUrl !== null && <JoinMeetLink meetUrl={meetUrl} />}
    </>
  );
}

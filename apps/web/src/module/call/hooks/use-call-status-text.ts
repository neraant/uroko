import { type CallDtoType, CallStatus } from "@workspace/contract/call/call.schema";
import { useFormatter, useTranslations } from "next-intl";

export function useCallStatusText(): (call: CallDtoType) => string {
  const t = useTranslations("call.status");
  const format = useFormatter();

  return ({ status, opensAt, isTutor, meetUrl }) => {
    if (status === CallStatus.Meet && meetUrl === null) {
      return isTutor ? t("addMeetLink") : t("noMeetLink");
    }
    return t(status, { time: format.dateTime(opensAt, "dateTime") });
  };
}

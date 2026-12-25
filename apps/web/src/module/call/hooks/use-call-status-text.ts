import type { CallDtoType } from "@workspace/contract/call/call.schema";
import { useFormatter, useTranslations } from "next-intl";

export function useCallStatusText(): (call: CallDtoType) => string {
  const t = useTranslations("call.status");
  const format = useFormatter();

  return ({ status, opensAt }) => t(status, { time: format.dateTime(opensAt, "dateTime") });
}

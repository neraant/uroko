import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import type { DraftStateType } from "@/module/homework/hooks/use-draft-autosave";
import { useErrorMessage } from "@/shared/error/use-error-message";

type DraftStateProps = {
  state: DraftStateType;
};

export function DraftState({ state }: DraftStateProps) {
  const t = useTranslations("homework.work.draft");
  const toErrorMessage = useErrorMessage();

  return (
    <Typography variant="text-sm" color={state.status === "failed" ? "destructive" : "muted"}>
      <span role="status">{state.status === "failed" ? toErrorMessage(state.error) : t(state.status)}</span>
    </Typography>
  );
}

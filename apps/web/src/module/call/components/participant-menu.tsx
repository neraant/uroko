import { useMutation } from "@tanstack/react-query";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/design-system/components/ui/dropdown-menu";
import { toast } from "@workspace/design-system/components/ui/toast";
import { EllipsisVerticalIcon, MicOffIcon, UserXIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CallParticipantType } from "@/module/call/utils/call.connection";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type ParticipantMenuProps = { lessonId: string; participant: CallParticipantType };

export function ParticipantMenu({ lessonId, participant }: ParticipantMenuProps) {
  const t = useTranslations("call.moderation");
  const toErrorMessage = useErrorMessage();
  const onError = (error: unknown) => void toast.add({ title: toErrorMessage(error), type: "error" });
  const mute = useMutation(orpc.call.mute.mutationOptions({ onError }));
  const remove = useMutation(orpc.call.remove.mutationOptions({ onError }));
  const input = { id: lessonId, userId: participant.id };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="secondary" size="icon-sm" aria-label={t("manage", { name: participant.name })}>
            <EllipsisVerticalIcon aria-hidden />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={!participant.isMicrophoneOn} onClick={() => mute.mutate(input)}>
          <MicOffIcon aria-hidden />
          {t("mute")}
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => remove.mutate(input)}>
          <UserXIcon aria-hidden />
          {t("remove")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

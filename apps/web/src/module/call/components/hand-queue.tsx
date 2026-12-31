import { useMutation } from "@tanstack/react-query";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import type { CallParticipantType } from "@/module/call/utils/call.connection";
import { getHandQueue } from "@/module/call/utils/hand-queue";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type HandQueueProps = { lessonId: string; participants: CallParticipantType[] };

export function HandQueue({ lessonId, participants }: HandQueueProps) {
  const t = useTranslations("call.hand");
  const toErrorMessage = useErrorMessage();
  const lower = useMutation(
    orpc.call.lowerHand.mutationOptions({
      onError: (error) => toast.add({ title: toErrorMessage(error), type: "error" }),
    }),
  );
  const queue = getHandQueue(participants);

  return (
    <div role="status" className="empty:hidden">
      {queue.length > 0 && (
        <Card role="region" aria-label={t("queue")}>
          <Card.Title>{t("queue")}</Card.Title>
          <ol className="flex flex-col gap-2">
            {queue.map(({ id, name }, index) => (
              <li key={id}>
                <Row justify="between" wrap={false}>
                  <span className="min-w-0 truncate">{`${index + 1}. ${name}`}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={t("lowerOf", { name })}
                    disabled={lower.isPending}
                    onClick={() => lower.mutate({ id: lessonId, userId: id })}
                  >
                    {t("lower")}
                  </Button>
                </Row>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}

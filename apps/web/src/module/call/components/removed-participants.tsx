import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useTranslations } from "next-intl";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { useChannel } from "@/shared/realtime/use-channel";

export function RemovedParticipants({ lessonId }: { lessonId: string }) {
  const t = useTranslations("call.moderation");
  const toErrorMessage = useErrorMessage();
  const { data: removed, refetch } = useSuspenseQuery(
    orpc.call.listRemoved.queryOptions({ input: { id: lessonId }, staleTime: 0 }),
  );
  useChannel(`lesson:${lessonId}`, {
    onEvent: ({ type }) => type === "call.removalsChanged" && void refetch(),
    onSync: () => void refetch(),
    keepWhenHidden: true,
  });
  const letBack = useMutation(
    orpc.call.letBack.mutationOptions({
      onSuccess: () => refetch(),
      onError: (error) => toast.add({ title: toErrorMessage(error), type: "error" }),
    }),
  );

  return removed.map(({ userId, name }) => (
    <Banner
      key={userId}
      title={t("removed", { name })}
      actions={
        <Button
          variant="outline"
          size="sm"
          disabled={letBack.isPending}
          onClick={() => letBack.mutate({ id: lessonId, userId })}
        >
          {t("letBack")}
        </Button>
      }
    />
  ));
}

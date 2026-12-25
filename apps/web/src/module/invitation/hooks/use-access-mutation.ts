import { useQueryClient } from "@tanstack/react-query";
import type { StudentAccessDtoType } from "@workspace/contract/invitation/invitation.schema";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

export function useAccessMutation(studentId: string) {
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const { queryKey } = orpc.invitation.get.queryOptions({ input: { id: studentId } });

  return {
    onSuccess: (access: StudentAccessDtoType) => void queryClient.setQueryData(queryKey, access),
    onError: (error: Error) => {
      toast.add({ title: toErrorMessage(error), type: "error" });
      return queryClient.invalidateQueries({ queryKey });
    },
  };
}

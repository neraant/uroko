import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

export function useEndCall(lessonId: string) {
  const router = useRouter();
  const { mutate, isPending, isSuccess, error } = useMutation(
    orpc.call.end.mutationOptions({ onSuccess: () => router.replace(`${routes.lessons}/${lessonId}`) }),
  );

  return { end: () => mutate({ id: lessonId }), isEnding: isPending || isSuccess, error };
}

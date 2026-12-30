import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkContentDtoType, WorkContentInputType } from "@workspace/contract/homework/homework.schema";
import { useEffect, useRef, useState } from "react";
import { unsentWork } from "@/shared/auth/unsent-work.store";
import { orpc } from "@/shared/orpc/orpc.client";

const SAVE_DELAY_MS = 1000;
const RETRY_DELAY_MS = 10_000;
const SERVER_ERROR = 500;

const serialize = (id: string, { text, files }: WorkContentDtoType) =>
  JSON.stringify({ id, text: text.trim(), fileIds: files.map((file) => file.id) } satisfies WorkContentInputType);
const deserialize = (snapshot: string) => JSON.parse(snapshot) as WorkContentInputType;

const isTemporary = (error: unknown) => !(error instanceof ORPCError) || error.status >= SERVER_ERROR;

type DraftAutosaveInputType = {
  homeworkId: string;
  storageKey: string;
  saved: WorkContentDtoType;
  content: WorkContentDtoType;
  isPaused: boolean;
};

export type DraftStateType =
  { status: "untouched" | "saving" | "saved" | "offline" } | { status: "failed"; error: unknown };

export const getWorkScope = (homeworkId: string) => ({ id: `homework.work.${homeworkId}` });

export function useDraftAutosave(input: DraftAutosaveInputType): DraftStateType {
  const { homeworkId, storageKey, content, isPaused } = input;
  const queryClient = useQueryClient();
  const [initialSnapshot] = useState(() => serialize(homeworkId, input.saved));
  const [savedSnapshot, setSavedSnapshot] = useState(initialSnapshot);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const snapshot = serialize(homeworkId, content);
  const hasChanges = snapshot !== savedSnapshot && !isPaused;

  const { mutate } = useMutation(
    orpc.homework.saveDraft.mutationOptions({
      networkMode: "always",
      scope: getWorkScope(homeworkId),
      onSuccess: (_data, { text, fileIds }) => {
        setSavedSnapshot(JSON.stringify({ id: homeworkId, text, fileIds }));
        setFailure(null);
        unsentWork.removeIfSaved(storageKey, text);
        const files = content.files.filter(({ id }) => fileIds.includes(id));
        queryClient.setQueryData(
          orpc.homework.getMine.queryOptions({ input: { id: homeworkId } }).queryKey,
          (homework) => (homework?.draft ? { ...homework, draft: { text, files } } : homework),
        );
      },
      onError: async (error) => {
        setFailure({ error });
        if (!isTemporary(error)) {
          await queryClient.invalidateQueries({ queryKey: orpc.homework.key() });
        }
      },
    }),
  );

  const unsaved = useRef<string | null>(null);
  useEffect(() => {
    unsaved.current = hasChanges ? snapshot : null;
  }, [hasChanges, snapshot]);
  useEffect(
    () => () => {
      if (unsaved.current !== null) {
        mutate(deserialize(unsaved.current));
      }
    },
    [mutate],
  );

  useEffect(() => {
    if (!hasChanges) {
      return;
    }
    const work = deserialize(snapshot);
    unsentWork.save(storageKey, { text: work.text, savedText: deserialize(savedSnapshot).text });
    const timer = setTimeout(() => mutate(work), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [hasChanges, snapshot, savedSnapshot, storageKey, mutate]);

  const canRetry = hasChanges && failure !== null && isTemporary(failure.error);
  useEffect(() => {
    if (!canRetry) {
      return;
    }
    const retry = () => mutate(deserialize(snapshot));
    const timer = setInterval(retry, RETRY_DELAY_MS);
    window.addEventListener("online", retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", retry);
    };
  }, [canRetry, snapshot, mutate]);

  if (!hasChanges) {
    return { status: savedSnapshot === initialSnapshot ? "untouched" : "saved" };
  }
  if (failure) {
    return isTemporary(failure.error) ? { status: "offline" } : { status: "failed", error: failure.error };
  }
  return { status: "saving" };
}

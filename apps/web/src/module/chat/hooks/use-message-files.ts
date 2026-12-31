import { MESSAGE_FILES_MAX } from "@workspace/contract/chat/chat.schema";
import { useState } from "react";
import { useFileUploads } from "@/shared/file/use-file-uploads";

export type MessageFilesType = ReturnType<typeof useMessageFiles>;

export function useMessageFiles() {
  const { add: upload, remove: removeUpload, ...files } = useFileUploads({ keepWhenHidden: true });
  const [hasTooMany, setHasTooMany] = useState(false);

  return {
    ...files,
    hasTooMany,
    hasUnfinished: files.uploads.some(({ status }) => status !== "ready"),
    add: (added: File[]) => {
      const remaining = MESSAGE_FILES_MAX - files.uploads.length;
      setHasTooMany(added.length > remaining);
      upload(added.slice(0, remaining));
    },
    remove: (key: string) => {
      setHasTooMany(false);
      removeUpload(key);
    },
  };
}

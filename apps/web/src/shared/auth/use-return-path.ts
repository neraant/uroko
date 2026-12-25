import { RETURN_PATH_PARAM, toReturnPath } from "@workspace/contract/auth/auth.return-path";
import { useSearchParams } from "next/navigation";

export function useReturnPath(): string | null {
  return toReturnPath(useSearchParams().get(RETURN_PATH_PARAM));
}

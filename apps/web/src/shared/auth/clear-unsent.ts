import { unsentMessages } from "@/shared/auth/unsent-messages.store";
import { unsentWork } from "@/shared/auth/unsent-work.store";

export function clearUnsent(): void {
  unsentMessages.clear();
  unsentWork.clear();
}

import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { MessageAuthorType } from "@workspace/contract/chat/chat.schema";
import { useTranslations } from "next-intl";

export function useAuthorName(): (author: MessageAuthorType | null) => string {
  const t = useTranslations("chat.message");

  return (author) => {
    if (!author) {
      return t("deletedUser");
    }
    return author.role === UserRole.Admin ? t("administrator") : author.name;
  };
}

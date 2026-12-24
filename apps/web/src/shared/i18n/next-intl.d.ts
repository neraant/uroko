import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import type { formats } from "@/shared/format/formats.const";
import type { messages } from "@/shared/i18n/messages.const";

declare module "next-intl" {
  interface AppConfig {
    Locale: LocaleType;
    Messages: (typeof messages)["en"];
    Formats: typeof formats;
  }
}

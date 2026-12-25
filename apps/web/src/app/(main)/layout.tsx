import { LabelsProvider } from "@workspace/design-system/components/layout/labels-provider";
import { ThemeProvider } from "@workspace/design-system/components/layout/theme-provider";
import { Toaster } from "@workspace/design-system/components/ui/toast";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { QueryProvider } from "@/shared/query/query.provider";
import { RealtimeProvider } from "@/shared/realtime/realtime.provider";
import "@workspace/design-system/globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.app");
  return {
    title: { default: t("title"), template: `%s | ${t("title")}` },
    description: t("description"),
  };
}

export default async function Layout({ children }: PropsWithChildren) {
  const locale = await getLocale();
  const { common } = await getMessages();

  return (
    <html lang={locale} className="antialiased" suppressHydrationWarning>
      <body>
        <NextIntlClientProvider>
          <LabelsProvider locale={locale} labels={common.labels}>
            <ThemeProvider>
              <QueryProvider>
                <RealtimeProvider>{children}</RealtimeProvider>
                <Toaster />
              </QueryProvider>
            </ThemeProvider>
          </LabelsProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

import { ThemeProvider } from "@workspace/design-system/components/layout/theme-provider";
import { Toaster } from "@workspace/design-system/components/ui/toast";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { QueryProvider } from "@/shared/query/query.provider";
import "@workspace/design-system/globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.app");
  return {
    title: { default: t("title"), template: `%s | ${t("title")}` },
    description: t("description"),
  };
}

export default async function Layout({ children }: PropsWithChildren) {
  return (
    <html lang={await getLocale()} className="antialiased" suppressHydrationWarning>
      <body>
        <NextIntlClientProvider>
          <ThemeProvider>
            <QueryProvider>
              {children}
              <Toaster />
            </QueryProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

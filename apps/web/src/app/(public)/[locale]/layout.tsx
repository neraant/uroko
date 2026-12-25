import { Locale } from "@workspace/contract/shared/locale.schema";
import { ThemeProvider } from "@workspace/design-system/components/layout/theme-provider";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { type LandingPageProps, readLandingLocale } from "@/app/_server/landing-page";
import { getSiteUrl } from "@/app/_server/site-url";
import "@workspace/design-system/globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(Locale).map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LandingPageProps): Promise<Metadata> {
  const locale = await readLandingLocale(params);
  const t = await getTranslations({ locale, namespace: "common.app" });
  return { metadataBase: getSiteUrl(), title: { default: t("title"), template: `%s | ${t("title")}` } };
}

export default async function Layout({ children, params }: PropsWithChildren<LandingPageProps>) {
  const locale = await readLandingLocale(params);

  return (
    <html data-scroll-behavior="smooth" lang={locale} className="scroll-smooth antialiased" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}

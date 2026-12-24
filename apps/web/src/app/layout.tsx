import { ThemeProvider } from "@workspace/design-system/components/layout/theme-provider";
import { Toaster } from "@workspace/design-system/components/ui/toast";
import type { Metadata } from "next";
import type { PropsWithChildren } from "react";
import { QueryProvider } from "@/shared/query/query.provider";
import { texts } from "@/shared/texts.const";
import "@workspace/design-system/globals.css";

export const metadata: Metadata = {
  title: { default: texts.app.title, template: `%s | ${texts.app.title}` },
  description: texts.app.description,
};

export default function Layout({ children }: PropsWithChildren) {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <QueryProvider>
            {children}
            <Toaster />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

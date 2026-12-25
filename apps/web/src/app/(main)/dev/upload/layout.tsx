import { Column } from "@workspace/design-system/components/layout/column";
import { getApp } from "@workspace/server/app";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("file.devUpload");
  return { title: t("title"), robots: { index: false } };
}

export default async function Layout({ children }: PropsWithChildren) {
  // `headers()` goes first: it makes the page dynamic, so `next build` never starts the server app.
  await headers();
  if (!getApp().services.storage.handleDevRequest) {
    notFound();
  }

  return (
    <Column as="main" padding="lg" className="mx-auto max-w-6xl">
      {children}
    </Column>
  );
}

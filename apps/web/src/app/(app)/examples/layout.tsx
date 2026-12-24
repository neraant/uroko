import type { Metadata } from "next";
import type { PropsWithChildren } from "react";
import { exampleTexts } from "@/module/example/const/texts.const";

export const metadata: Metadata = { title: exampleTexts.page.title };

export default function Layout({ children }: PropsWithChildren) {
  return children;
}

import type { Metadata } from "next";
import type { PropsWithChildren } from "react";
import { authTexts } from "@/module/auth/const/texts.const";

export const metadata: Metadata = { title: authTexts.signIn.title };

export default function Layout({ children }: PropsWithChildren) {
  return children;
}

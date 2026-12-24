import type { Metadata } from "next";
import type { PropsWithChildren } from "react";
import { authTexts } from "@/module/auth/const/texts.const";

export const metadata: Metadata = { title: authTexts.signUp.title };

export default function Layout({ children }: PropsWithChildren) {
  return children;
}

import { RETURN_PATH_PARAM, toReturnPath } from "@workspace/contract/auth/auth.return-path";
import { redirect } from "next/navigation";
import type { PropsWithChildren } from "react";
import { getActor } from "@/app/_server/actor";
import { getRequestPath } from "@/app/_server/request-path";
import { EntryCard } from "@/shared/layout/entry-card";
import { routes } from "@/shared/routes.const";

export default async function Layout({ children }: PropsWithChildren) {
  const [pathname, search] = (await getRequestPath()).split("?");
  if (pathname !== routes.resetPassword && (await getActor())) {
    redirect(toReturnPath(new URLSearchParams(search).get(RETURN_PATH_PARAM)) ?? routes.home);
  }

  return <EntryCard>{children}</EntryCard>;
}

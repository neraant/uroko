import { CalmTone } from "@workspace/design-system/components/layout/calm-tone";
import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";

export default async function Layout({ children }: PropsWithChildren) {
  await requireActor();

  return (
    <CalmTone as="main" padding="lg" className="min-h-dvh">
      {children}
    </CalmTone>
  );
}

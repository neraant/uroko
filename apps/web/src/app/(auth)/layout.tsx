import { Center } from "@workspace/design-system/components/layout/center";
import { Card } from "@workspace/design-system/components/ui/card";
import { redirect } from "next/navigation";
import type { PropsWithChildren } from "react";
import { getActor } from "@/app/_server/actor";
import { routes } from "@/shared/routes.const";

export default async function Layout({ children }: PropsWithChildren) {
  if (await getActor()) {
    redirect(routes.home);
  }

  return (
    <Center>
      <Card as="main" width="sm" padding="lg" gap="xl">
        {children}
      </Card>
    </Center>
  );
}

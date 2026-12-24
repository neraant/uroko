import { Center } from "@workspace/design-system/components/layout/center";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { redirect } from "next/navigation";
import type { PropsWithChildren } from "react";
import { getActor } from "@/app/_server/actor";
import { LocaleSwitcher } from "@/shared/i18n/locale-switcher";
import { routes } from "@/shared/routes.const";

export default async function Layout({ children }: PropsWithChildren) {
  if (await getActor()) {
    redirect(routes.home);
  }

  return (
    <Center>
      <Column align="center" className="w-full">
        <Card as="main" width="sm" padding="lg" gap="xl">
          {children}
        </Card>
        <LocaleSwitcher />
      </Column>
    </Center>
  );
}

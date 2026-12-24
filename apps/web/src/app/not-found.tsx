import { Center } from "@workspace/design-system/components/layout/center";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import Link from "next/link";
import { routes } from "@/shared/routes.const";
import { texts } from "@/shared/texts.const";

export default function NotFound() {
  return (
    <Center>
      <Card width="sm" padding="lg" gap="xl" align="center">
        <Card.Header align="center">
          <Card.Title variant="heading-sm" as="h1" align="center">
            {texts.notFound.title}
          </Card.Title>
          <Card.Description align="center">{texts.notFound.description}</Card.Description>
        </Card.Header>
        <Link href={routes.home} className={buttonVariants()}>
          {texts.notFound.goHome}
        </Link>
      </Card>
    </Center>
  );
}

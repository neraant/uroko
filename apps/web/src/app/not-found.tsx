import { Center } from "@workspace/design-system/components/layout/center";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { routes } from "@/shared/routes.const";

export default function NotFound() {
  const t = useTranslations("common.notFound");

  return (
    <Center>
      <Card width="sm" padding="lg" gap="xl" align="center">
        <Card.Header align="center">
          <Card.Title variant="heading-sm" as="h1" align="center">
            {t("title")}
          </Card.Title>
          <Card.Description align="center">{t("description")}</Card.Description>
        </Card.Header>
        <Link href={routes.home} className={buttonVariants()}>
          {t("goHome")}
        </Link>
      </Card>
    </Center>
  );
}

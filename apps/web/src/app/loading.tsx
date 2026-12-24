import { Center } from "@workspace/design-system/components/layout/center";
import { Column } from "@workspace/design-system/components/layout/column";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";

export default function Loading() {
  const t = useTranslations("common");

  return (
    <Center>
      <Column align="center" gap="sm">
        <Spinner className="size-6" />
        <Typography variant="text-sm" color="muted">
          {t("loading")}
        </Typography>
      </Column>
    </Center>
  );
}

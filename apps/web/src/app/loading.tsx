import { Center } from "@workspace/design-system/components/layout/center";
import { Column } from "@workspace/design-system/components/layout/column";
import { Spinner } from "@workspace/design-system/components/ui/spinner";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { texts } from "@/shared/texts.const";

export default function Loading() {
  return (
    <Center>
      <Column align="center" gap="sm">
        <Spinner className="size-6" />
        <Typography variant="text-sm" color="muted">
          {texts.loading.label}
        </Typography>
      </Column>
    </Center>
  );
}

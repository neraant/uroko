import { Column } from "@workspace/design-system/components/layout/column";
import { Progress } from "@workspace/design-system/components/ui/progress";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useMicrophoneLevel } from "@/module/call/hooks/use-microphone-level";

const HEARD_LEVEL = 40;

export function MicrophoneLevel({ track }: { track: MediaStreamTrack }) {
  const t = useTranslations("call.deviceTest.microphone");
  const level = useMicrophoneLevel(track);
  const [isHeard, setIsHeard] = useState(false);

  if (!isHeard && level >= HEARD_LEVEL) {
    setIsHeard(true);
  }

  return (
    <Column gap="xs">
      <Progress value={level} aria-hidden />
      <div role="status">
        <Typography variant="text-sm" color="muted">
          {isHeard ? t("heard") : t("saySomething")}
        </Typography>
      </div>
    </Column>
  );
}

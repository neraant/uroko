import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { useTranslations } from "next-intl";
import type { DeviceStateType } from "@/module/call/hooks/use-device-test";
import { DEVICE_KINDS, type DeviceKindType, type DeviceProblemType } from "@/module/call/utils/capture-devices";
import { detectBrowser } from "@/module/call/utils/detect-browser";

type DeviceProblemsProps = {
  states: Record<DeviceKindType, DeviceStateType>;
  onRetry: (kinds: DeviceKindType[]) => void;
};

export function DeviceProblems({ states, onRetry }: DeviceProblemsProps) {
  const t = useTranslations("call.deviceTest.problem");
  const kindsByProblem = new Map<DeviceProblemType, DeviceKindType[]>();
  for (const kind of DEVICE_KINDS) {
    const state = states[kind];
    if (state.status === "failed") {
      kindsByProblem.set(state.problem, [...(kindsByProblem.get(state.problem) ?? []), kind]);
    }
  }

  return [...kindsByProblem].map(([problem, kinds]) => {
    const devices = kinds.length === DEVICE_KINDS.length ? "both" : (kinds[0] ?? "both");

    return (
      <Banner
        key={problem}
        variant="warning"
        title={t(`${problem}.title`, { devices })}
        actions={
          problem !== "unsupported" && (
            <Button variant="outline" size="sm" onClick={() => onRetry(kinds)}>
              {t("tryAgain")}
            </Button>
          )
        }
      >
        <Column gap="xs">
          {problem === "blocked" ? (
            <>
              <p>{t(`blocked.steps.${detectBrowser(navigator)}`)}</p>
              <p>{t("blocked.system")}</p>
            </>
          ) : (
            <p>{t(`${problem}.description`)}</p>
          )}
          <p>{t("joinAnyway")}</p>
        </Column>
      </Banner>
    );
  });
}

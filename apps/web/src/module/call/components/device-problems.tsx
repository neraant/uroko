import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { useTranslations } from "next-intl";
import { DEVICE_KINDS, type DeviceKindType, type DeviceProblemType } from "@/module/call/utils/capture-devices";
import { detectBrowser } from "@/module/call/utils/detect-browser";

type DeviceProblemsProps = {
  problems: Partial<Record<DeviceKindType, DeviceProblemType>>;
  onRetry: (kinds: DeviceKindType[]) => void;
  canJoinWithout?: boolean;
};

export function DeviceProblems({ problems, onRetry, canJoinWithout = false }: DeviceProblemsProps) {
  const t = useTranslations("call.deviceTest.problem");
  const kindsByProblem = new Map<DeviceProblemType, DeviceKindType[]>();
  for (const kind of DEVICE_KINDS) {
    const problem = problems[kind];
    if (problem) {
      kindsByProblem.set(problem, [...(kindsByProblem.get(problem) ?? []), kind]);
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
          {canJoinWithout && <p>{t("joinAnyway")}</p>}
        </Column>
      </Banner>
    );
  });
}

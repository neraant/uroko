"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProfileDtoType } from "@workspace/contract/profile/profile.schema";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { detectTimeZone, hasSameClock, toTimeZoneLabel } from "@/module/profile/utils/time-zone";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { rememberChosenLocale, takeChosenLocale } from "@/shared/i18n/chosen-locale";
import { orpc } from "@/shared/orpc/orpc.client";

const KEPT_TIME_ZONE_KEY = "uroko_kept_time_zone";

export function ProfileSync() {
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: profile } = useQuery(orpc.profile.get.queryOptions());

  const onSuccess = (saved: ProfileDtoType) => {
    queryClient.setQueryData(orpc.profile.get.queryKey(), saved);
    router.refresh();
  };
  const { mutate: initialize } = useMutation(orpc.profile.initialize.mutationOptions({ onSuccess }));
  const { mutate: update } = useMutation(orpc.profile.update.mutationOptions({ onSuccess }));

  useEffect(() => {
    if (!profile) return;

    const chosenLocale = takeChosenLocale();
    if (chosenLocale && profile.locale && chosenLocale !== profile.locale) {
      update({ locale: chosenLocale }, { onError: () => rememberChosenLocale(chosenLocale) });
    }
    const browserTimeZone = detectTimeZone();
    if (profile.timeZone === null && browserTimeZone) {
      initialize({ locale, timeZone: browserTimeZone });
    }
  }, [profile, locale, initialize, update]);

  return profile?.timeZone ? <TimeZoneBanner timeZone={profile.timeZone} onSwitch={onSuccess} /> : null;
}

type TimeZoneBannerProps = {
  timeZone: string;
  onSwitch: (profile: ProfileDtoType) => void;
};

function TimeZoneBanner({ timeZone, onSwitch }: TimeZoneBannerProps) {
  const t = useTranslations("profile.timeZoneBanner");
  const toErrorMessage = useErrorMessage();
  const [keptPair, setKeptPair] = useState(() => window.localStorage.getItem(KEPT_TIME_ZONE_KEY));
  const { mutate, isPending } = useMutation(
    orpc.profile.update.mutationOptions({
      onSuccess: onSwitch,
      onError: (error) => toast.add({ title: toErrorMessage(error), type: "error" }),
    }),
  );
  const browserTimeZone = detectTimeZone();
  const pair = `${timeZone} ${browserTimeZone}`;

  if (!browserTimeZone || keptPair === pair || hasSameClock(timeZone, browserTimeZone)) {
    return null;
  }

  function keep() {
    window.localStorage.setItem(KEPT_TIME_ZONE_KEY, pair);
    setKeptPair(pair);
  }

  return (
    <Banner
      className="mb-6"
      title={t("title")}
      actions={
        <>
          <Button size="sm" disabled={isPending} onClick={() => mutate({ timeZone: browserTimeZone })}>
            {t("switch")}
          </Button>
          <Button size="sm" variant="ghost" disabled={isPending} onClick={keep}>
            {t("keep")}
          </Button>
        </>
      }
    >
      {t("description", { saved: toTimeZoneLabel(timeZone), browser: toTimeZoneLabel(browserTimeZone) })}
    </Banner>
  );
}

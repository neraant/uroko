"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { GoogleConnectionStatus, GoogleConnectResult } from "@workspace/contract/google/google.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { ConnectGoogleButton } from "@/module/google/components/connect-google-button";
import { DisconnectGoogleDialog } from "@/module/google/components/disconnect-google-dialog";
import { GoogleCalendarSelect } from "@/module/google/components/google-calendar-select";
import { orpc } from "@/shared/orpc/orpc.client";

const FAILED_RESULTS = [GoogleConnectResult.Denied, GoogleConnectResult.NotGranted, GoogleConnectResult.Failed];

export function GoogleSettings() {
  use(browser());
  const t = useTranslations("google");
  const result = useSearchParams().get("result");
  const failure = FAILED_RESULTS.find((value) => value === result);
  const { data, refetch, isFetching } = useSuspenseQuery(orpc.google.getSettings.queryOptions());
  const { connection, calendars } = data;
  const isActive = connection?.status === GoogleConnectionStatus.Active;

  return (
    <Column gap="md">
      {failure && !isActive && <Banner variant="destructive" title={t(`results.${failure}`)} />}
      {isActive && calendars && connection.calendarId === null && (
        <Banner variant="warning" title={t("connection.noCalendar.title")}>
          {t("connection.noCalendar.description")}
        </Banner>
      )}
      <Card gap="md">
        <Card.Header>
          <Row justify="between">
            <Card.Title as="h2">{t("connect.title")}</Card.Title>
            {isActive && <Badge variant="success">{t("connection.connected")}</Badge>}
          </Row>
          <Card.Description className="break-words">{connection?.email ?? t("connect.description")}</Card.Description>
        </Card.Header>
        {!connection && <ConnectGoogleButton>{t("connect.submit")}</ConnectGoogleButton>}
        {connection && !isActive && (
          <>
            <Card.Description>{t("reconnect.description")}</Card.Description>
            <Row gap="sm">
              <ConnectGoogleButton>{t("reconnect.submit")}</ConnectGoogleButton>
              <DisconnectGoogleDialog />
            </Row>
          </>
        )}
        {isActive && (
          <>
            {calendars ? (
              <GoogleCalendarSelect calendars={calendars} calendarId={connection.calendarId} />
            ) : (
              <Banner
                variant="warning"
                title={t("connection.calendarsFailed")}
                actions={
                  <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>
                    {t("connection.retry")}
                  </Button>
                }
              />
            )}
            <DisconnectGoogleDialog />
          </>
        )}
      </Card>
    </Column>
  );
}

function GoogleSettingsSkeleton() {
  return (
    <Card gap="md" aria-hidden>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-5 w-full max-w-md" />
      <Skeleton className="h-10 w-56" />
    </Card>
  );
}

GoogleSettings.Skeleton = GoogleSettingsSkeleton;

"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { orpc } from "@/shared/orpc/orpc.client";

export function CurrentUser() {
  use(browser());
  const t = useTranslations("auth.currentUser");
  const {
    data: { actor },
  } = useSuspenseQuery(orpc.auth.me.queryOptions());

  return (
    <Card width="sm">
      <Card.Header>
        <Card.Description>{t("signedInAs")}</Card.Description>
        <Card.Title variant="heading-sm" as="h2">
          {actor.name}
        </Card.Title>
        <Card.Description>{actor.email}</Card.Description>
      </Card.Header>
    </Card>
  );
}

function CurrentUserSkeleton() {
  return (
    <Card width="sm" aria-hidden>
      <Card.Header>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-5 w-48" />
      </Card.Header>
    </Card>
  );
}

CurrentUser.Skeleton = CurrentUserSkeleton;

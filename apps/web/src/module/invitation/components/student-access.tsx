"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { InvitationState, type StudentAccessDtoType } from "@workspace/contract/invitation/invitation.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Card } from "@workspace/design-system/components/ui/card";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { DisconnectStudent } from "@/module/invitation/components/disconnect-student";
import { InvitationLink } from "@/module/invitation/components/invitation-link";
import { InviteStudentForm } from "@/module/invitation/components/invite-student-form";
import { orpc } from "@/shared/orpc/orpc.client";

const BADGE_VARIANT = {
  [InvitationState.NotInvited]: "outline",
  [InvitationState.Invited]: "warning",
  [InvitationState.Connected]: "success",
} as const;

type StudentAccessProps = { studentId: string };

export function StudentAccess({ studentId }: StudentAccessProps) {
  use(browser());
  const t = useTranslations("invitation.access");
  const { data: access } = useSuspenseQuery(orpc.invitation.get.queryOptions({ input: { id: studentId } }));

  return (
    <Card as="section" gap="md">
      <Row justify="between">
        <Card.Title as="h2">{t("title")}</Card.Title>
        <Badge variant={BADGE_VARIANT[access.state]}>{t(`state.${access.state}`)}</Badge>
      </Row>
      <AccessDetails studentId={studentId} access={access} />
    </Card>
  );
}

function AccessDetails({ studentId, access }: StudentAccessProps & { access: StudentAccessDtoType }) {
  const t = useTranslations("invitation.access");

  if (access.state === InvitationState.Connected) {
    return (
      <Row justify="between">
        <Card.Description className="break-all">{t("connectedAs", { email: access.accountEmail })}</Card.Description>
        <DisconnectStudent studentId={studentId} />
      </Row>
    );
  }

  return (
    <>
      {access.state === InvitationState.Invited ? (
        <InvitationLink studentId={studentId} invitation={access} />
      ) : (
        <Card.Description>{t(`reason.${access.reason}`)}</Card.Description>
      )}
      {(access.state === InvitationState.NotInvited || !access.email) && (
        <InviteStudentForm key={`${access.state}:${access.cardEmail}`} studentId={studentId} access={access} />
      )}
    </>
  );
}

function StudentAccessSkeleton() {
  return (
    <Card gap="md" aria-hidden>
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-5 w-full max-w-md" />
      <Skeleton className="h-10 w-full" />
    </Card>
  );
}

StudentAccess.Skeleton = StudentAccessSkeleton;

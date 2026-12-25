"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { InvitationPreviewDtoType } from "@workspace/contract/invitation/invitation.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { type ReactNode, use } from "react";
import { browser } from "react-dom";
import { AcceptInvitation } from "@/module/invitation/components/accept-invitation";
import { StudentAccountRequired } from "@/module/invitation/components/student-account-required";
import { useViewer } from "@/module/invitation/hooks/use-viewer";
import { orpc } from "@/shared/orpc/orpc.client";

type InvitationProps = {
  token: string;
  path: string;
  renderSignUp: (invitation: InvitationPreviewDtoType) => ReactNode;
};

export function Invitation({ token, path, renderSignUp }: InvitationProps) {
  use(browser());
  const { data: invitation } = useSuspenseQuery(orpc.invitation.preview.queryOptions({ input: { token } }));
  const viewer = useViewer();

  if (!viewer) {
    return renderSignUp(invitation);
  }
  if (viewer.role !== UserRole.Student) {
    return <StudentAccountRequired email={viewer.email} path={path} />;
  }
  return <AcceptInvitation token={token} path={path} tutorName={invitation.tutorName} email={viewer.email} />;
}

function InvitationSkeleton() {
  return (
    <Column gap="md" aria-hidden>
      <Skeleton className="h-7 w-full" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-10 w-full" />
    </Column>
  );
}

Invitation.Skeleton = InvitationSkeleton;

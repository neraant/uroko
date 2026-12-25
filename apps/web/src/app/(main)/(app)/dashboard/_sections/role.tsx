"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { notFound } from "next/navigation";
import { use } from "react";
import { browser } from "react-dom";
import { StudentSection } from "@/app/(main)/(app)/dashboard/_sections/student";
import { TutorSection } from "@/app/(main)/(app)/dashboard/_sections/tutor";
import { orpc } from "@/shared/orpc/orpc.client";

export function RoleSection() {
  use(browser());
  const { data } = useSuspenseQuery(orpc.auth.me.queryOptions());

  switch (data.workspace.role) {
    case UserRole.Tutor:
      return <TutorSection />;
    case UserRole.Student:
      return <StudentSection />;
    case UserRole.Admin:
      return notFound();
  }
}

function RoleSectionSkeleton() {
  return (
    <Column gap="xl" aria-hidden>
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </Column>
  );
}

RoleSection.Skeleton = RoleSectionSkeleton;

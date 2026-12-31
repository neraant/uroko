"use client";

import { type ComponentProps, type ReactNode, Suspense } from "react";
import { SectionErrorBoundary } from "@/shared/error/section-error";
import { SectionCard } from "@/shared/layout/section-card";

type BlockProps = ComponentProps<typeof SectionCard> & { fallback: ReactNode };

export function Block({ title, link, fallback, children }: BlockProps) {
  return (
    <SectionErrorBoundary title={title}>
      <SectionCard title={title} link={link}>
        <Suspense fallback={fallback}>{children}</Suspense>
      </SectionCard>
    </SectionErrorBoundary>
  );
}

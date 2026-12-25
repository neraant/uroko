"use client";

import { Suspense } from "react";
import { TeachingForm } from "@/module/profile/components/teaching-form";

export default function Page() {
  return (
    <Suspense fallback={<TeachingForm.Skeleton />}>
      <TeachingForm />
    </Suspense>
  );
}

"use client";

import { Suspense } from "react";
import { GoogleSettings } from "@/module/google/components/google-settings";

export default function Page() {
  return (
    <Suspense fallback={<GoogleSettings.Skeleton />}>
      <GoogleSettings />
    </Suspense>
  );
}

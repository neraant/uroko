"use client";

import { Suspense } from "react";
import { ProfileForm } from "@/module/profile/components/profile-form";

export default function Page() {
  return (
    <Suspense fallback={<ProfileForm.Skeleton />}>
      <ProfileForm />
    </Suspense>
  );
}

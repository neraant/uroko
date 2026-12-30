"use client";

import { Suspense } from "react";
import { EmailSwitches } from "@/module/notification/components/email-switches";

export default function Page() {
  return (
    <Suspense fallback={<EmailSwitches.Skeleton />}>
      <EmailSwitches />
    </Suspense>
  );
}

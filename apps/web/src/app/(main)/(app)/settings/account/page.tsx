"use client";

import { DevicesCard } from "@/module/auth/components/devices-card";
import { DeleteAccountCard } from "@/module/profile/components/delete-account-card";

export default function Page() {
  return (
    <>
      <DevicesCard />
      <DeleteAccountCard />
    </>
  );
}

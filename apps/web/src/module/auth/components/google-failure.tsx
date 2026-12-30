"use client";

import { GOOGLE_PROVIDER, PROVIDER_PARAM } from "@workspace/contract/auth/auth.return-path";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { useSearchParams } from "next/navigation";
import { useErrorMessage } from "@/shared/error/use-error-message";

export function GoogleFailure() {
  const params = useSearchParams();
  const toErrorMessage = useErrorMessage();

  if (params.get(PROVIDER_PARAM) !== GOOGLE_PROVIDER || !params.has("error")) {
    return null;
  }
  return <FormError>{toErrorMessage({ code: params.get("error") })}</FormError>;
}

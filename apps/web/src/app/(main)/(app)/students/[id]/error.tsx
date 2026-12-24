"use client";

import { type ErrorPageProps, ErrorState } from "@/shared/error/error-state";

export default function ErrorPage(props: ErrorPageProps) {
  return <ErrorState titleAs="h2" {...props} />;
}

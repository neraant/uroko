"use client";

import { type ErrorPageProps, ErrorState } from "@/shared/error/error-state";

export default function ErrorPage(props: ErrorPageProps) {
  return <ErrorState as="main" className="min-h-dvh" {...props} />;
}

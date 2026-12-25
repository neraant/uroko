"use client";

import { ORPCError } from "@orpc/client";
import { type ErrorPageProps, ErrorState } from "@/shared/error/error-state";
import { NotFoundState } from "@/shared/error/not-found-state";

const MISSING_LESSON_CODES = ["NOT_FOUND", "BAD_REQUEST"];

export default function ErrorPage(props: ErrorPageProps) {
  const isMissing = props.error instanceof ORPCError && MISSING_LESSON_CODES.includes(String(props.error.code));
  return isMissing ? <NotFoundState /> : <ErrorState {...props} />;
}

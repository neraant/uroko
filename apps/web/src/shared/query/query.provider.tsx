"use client";

import { ORPCError } from "@orpc/client";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type PropsWithChildren, useState } from "react";
import { getSignInPath, isPublicPath } from "@/shared/routes.const";

const MAX_RETRIES = 2;
const STALE_TIME_MS = 30_000;

export function QueryProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const [queryClient] = useState(() => createQueryClient((path) => router.replace(getSignInPath(path))));

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function createQueryClient(goToSignIn: (returnPath: string) => void): QueryClient {
  function onError(error: Error) {
    const { pathname, search } = window.location;
    if (isExpiredSession(error) && !isPublicPath(pathname)) {
      goToSignIn(`${pathname}${search}`);
    }
  }

  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: { queries: { retry: shouldRetry, staleTime: STALE_TIME_MS } },
  });
}

function shouldRetry(failureCount: number, error: Error): boolean {
  return !(error instanceof ORPCError) && failureCount < MAX_RETRIES;
}

function isExpiredSession(error: Error): boolean {
  return error instanceof ORPCError && error.code === "UNAUTHORIZED";
}
